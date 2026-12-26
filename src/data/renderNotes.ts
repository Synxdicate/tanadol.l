// Turns the Markdown of the Obsidian notes into HTML. Runs at build time only (vite.config.ts),
// so the Markdown and math libraries never reach the browser.
import MarkdownIt from 'markdown-it'
import katex from 'katex'

export interface NoteMeta {
  slug: string
  title: string
  folder: string
  tags: string[]
  /** when the text last changed, or the day written on an older note (yyyy-mm-dd) */
  updated?: string
  written?: string
}

export interface Note extends NoteMeta {
  html: string
  /** plain text, for search */
  text: string
  toc: { id: string; text: string; level: number }[]
  /** notes that link here */
  backlinks: string[]
}

/** A note as the lists and the graph know it; its HTML and text are loaded apart. */
export type NoteEntry = Omit<Note, 'html' | 'text'>

export interface NoteSource {
  slug: string
  raw: string
}

interface Env {
  bySlugTitle: Map<string, string>
  images: Set<string>
  drawings: Record<string, string>
  links: Set<string>
}

export const parseNote = ({ slug, raw }: NoteSource): NoteMeta & { body: string } => {
  const [, head = '', body = raw] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? []
  const field = (k: string) => head.match(new RegExp(`^${k}: (.*)$`, 'm'))?.[1].trim() ?? ''
  return {
    slug,
    title: field('title') || slug,
    folder: field('folder'),
    tags: field('tags').split(',').map((t) => t.trim()).filter(Boolean),
    updated: field('updated') || undefined,
    written: field('written') || undefined,
    body,
  }
}

/** Older notes were made from a template: a date, status and tags on top, the title again, and empty closing sections. */
export const withoutTemplate = (body: string, title: string) =>
  body
    .replace(/^\s*(?:\d{4}-\d{2}-\d{2}[ \t]*(?:\n|$))?(?:\s*(?:status|tags):.*(?:\n|$))*/i, '')
    .replace(/^\s*# +(.*)\n/, (line, h: string) => (h.trim().toLowerCase() === title.toLowerCase() ? '' : line))
    .replace(/\s*\*\*Reference\*\*\s*$/, '')
    .replace(/(?:\s*\n(?:---|#+ (?:QnA|Relevant)?)[ \t]*)+\s*$/, '')

// Obsidian keeps single line breaks and turns bare URLs into links
const md = new MarkdownIt({ breaks: true, linkify: true })
const esc = md.utils.escapeHtml
const COPY = '<button type="button" class="copy">Copy</button>'
const ENLARGE = '<button type="button" class="enlarge">Enlarge</button>'
// stands in for a picture that is not published (course slides), until the page is put together
const NO_IMAGE = '<!--no image-->'

// $inline$ and $$display$$ math, as MathML (no font files or stylesheet needed)
md.inline.ruler.before('escape', 'math', (state, silent) => {
  const m = /^\$\$([\s\S]+?)\$\$|^\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/.exec(state.src.slice(state.pos))
  if (!m) return false
  if (!silent) {
    // Obsidian's MathJax also takes a_\\vec{b} without braces
    state.push('html_inline', '', 0).content = katex.renderToString((m[1] ?? m[2]).replace(/([_^])(\\(?:vec|bar)\{[^{}]*\})/g, '$1{$2}'), {
      displayMode: m[1] !== undefined,
      output: 'mathml',
      throwOnError: false,
      strict: 'ignore',
    })
  }
  state.pos += m[0].length
  return true
})

// [[note]], [[note#heading|label]] and ![[image.png]]
md.inline.ruler.before('link', 'wikilink', (state, silent) => {
  const m = /^(!?)\[\[([^\]|#]*)(?:#([^\]|]*))?(?:\|([^\]]*))?\]\]/.exec(state.src.slice(state.pos))
  if (!m) return false
  if (!silent) {
    const env = state.env as unknown as Env
    const [, embed, target, heading, label] = m
    const name = target.trim().split('/').pop() ?? ''
    const out = state.push('html_inline', '', 0)
    if (embed && env.drawings[name]) {
      // a drawing wider than the text column can be opened at full size
      const svg = env.drawings[name].trim()
      const wide = Number(svg.match(/ width="([\d.]+)"/)?.[1]) > 620
      out.content = `<span class="sketch">${svg}${wide ? ENLARGE : ''}</span>`
    } else if (embed) {
      const file = name.replace(/\.\w+$/, '.webp')
      out.content = env.images.has(file)
        ? `<img src="/notes/${encodeURIComponent(file)}" alt="${esc(name.replace(/\.\w+$/, '').replace(/-/g, ' '))}" loading="lazy">`
        : NO_IMAGE
    } else {
      const slug = env.bySlugTitle.get(name.toLowerCase())
      const text = esc(label?.trim() || (heading ? `${name} › ${heading}` : name))
      if (slug) env.links.add(slug)
      // a link to a note that is not published stays readable as plain text
      out.content = slug ? `<a href="/notes/${slug}${heading ? '#' + headingId(heading) : ''}">${text}</a>` : text
    }
  }
  state.pos += m[0].length
  return true
})

// tables scroll sideways on phones instead of widening the page
md.renderer.rules.table_open = () => '<div class="table-scroll" tabindex="0" role="region" aria-label="Table"><table>'
md.renderer.rules.table_close = () => '</table></div>'
md.renderer.rules.fence = (tokens, i) => `<div class="code"><pre tabindex="0"><code>${esc(tokens[i].content)}</code></pre>${COPY}</div>`
const linkOpen: NonNullable<typeof md.renderer.rules.link_open> = (tokens, i, o, _e, self) => {
  tokens[i].attrSet('target', '_blank')
  tokens[i].attrSet('rel', 'noopener noreferrer')
  return self.renderToken(tokens, i, o)
}
md.renderer.rules.link_open = linkOpen

const headingId = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')

const plain = (html: string) =>
  html
    .replaceAll(COPY, ' ')
    .replaceAll(ENLARGE, ' ')
    .replace(/<annotation[\s\S]*?<\/annotation>/g, '')
    // a formula is one word, not one word per symbol
    .replace(/<math[\s\S]*?<\/math>/g, (m) => m.replace(/<[^>]+>/g, ''))
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

export function renderNotes(sources: NoteSource[], images: string[] = [], drawings: Record<string, string> = {}): Note[] {
  const parsed = sources.map(parseNote)
  const bySlugTitle = new Map(parsed.map((n) => [n.title.toLowerCase(), n.slug]))
  const linksFrom = new Map<string, Set<string>>()

  const notes = parsed.map(({ body, ...meta }) => {
    const links = new Set<string>()
    const env = { bySlugTitle, images: new Set(images), drawings, links } satisfies Env as never
    // the only raw HTML the notes use
    const tokens = md.parse(withoutTemplate(body, meta.title).replace(/<\/?(?:center|u)>|<br\s*\/?>/g, '').replace(/^(\s*- )\[ \] /gm, '$1☐ '), env)
    const toc: Note['toc'] = []
    const seen = new Map<string, number>()
    // the page title is the h1, so the note's own headings start at h2
    const top = Math.min(...tokens.filter((t) => t.type === 'heading_open').map((t) => Number(t.tag[1])))
    tokens.forEach((t, i) => {
      if (t.type !== 'heading_open' && t.type !== 'heading_close') return
      const level = Math.min(6, Number(t.tag[1]) - top + 2)
      t.tag = `h${level}`
      if (t.type === 'heading_close') return
      const text = plain(md.renderer.render(tokens[i + 1].children ?? [], md.options, env))
      const base = headingId(text) || 'section'
      const n = seen.get(base) ?? 0
      seen.set(base, n + 1)
      const id = n ? `${base}-${n + 1}` : base
      t.attrSet('id', id)
      toc.push({ id, text, level })
    })
    const html = md.renderer
      .render(tokens, md.options, env)
      // where a picture was left out, close the gap: no blank lines, empty paragraphs or list items
      .replace(new RegExp(`(?:<br>\\s*)?${NO_IMAGE}`, 'g'), '')
      .replace(/(<(?:p|li)>)\s*<br>\s*/g, '$1')
      .replace(/<p>\s*<\/p>\s*/g, '')
      .replace(/<li>\s*<\/li>\s*/g, '')
    linksFrom.set(meta.slug, links)
    return { ...meta, html, text: plain(html), toc, backlinks: [] as string[] }
  })

  for (const n of notes) n.backlinks = notes.filter((o) => o.slug !== n.slug && linksFrom.get(o.slug)?.has(n.slug)).map((o) => o.slug)

  // folder by folder; the note named after its folder comes first, the rest in natural order
  const isIndex = (n: NoteMeta) => n.folder.split('/').pop() === n.title
  return notes.sort(
    (a, b) =>
      a.folder.localeCompare(b.folder) || Number(isIndex(b)) - Number(isIndex(a)) || a.title.localeCompare(b.title, 'en', { numeric: true }),
  )
}

