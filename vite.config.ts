import { defineConfig, type Connect, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { GET as api } from './api/index'
import { parseArticle, toMeta, type ArticleMeta } from './src/data/parseArticle'
import { noteText } from './src/data/noteText'
import { parseNote, renderNotes, type Note } from './src/data/renderNotes'
import { isIndex, splitDay } from './src/data/noteTopics'
import { PAGES, SITE, tabTitle } from './src/data/pages'

const ESSAYS = resolve(__dirname, 'src/content/articles')
const ID = 'virtual:article-index'

const readEssays = (): ArticleMeta[] =>
  readdirSync(ESSAYS)
    .filter((f) => f.endsWith('.md'))
    .map((f) => toMeta(parseArticle(f.replace(/\.md$/, ''), readFileSync(resolve(ESSAYS, f), 'utf8'))))
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'th'))

// `virtual:article-index`: every essay's front matter + reading time, without the text,
// sorted newest first (same order as src/data/articles.ts).
function articleIndex(): Plugin {
  return {
    name: 'article-index',
    resolveId: (id) => (id === ID ? '\0' + ID : undefined),
    load(id) {
      if (id !== '\0' + ID) return
      for (const f of readdirSync(ESSAYS)) if (f.endsWith('.md')) this.addWatchFile(resolve(ESSAYS, f))
      return `export default ${JSON.stringify(readEssays())}`
    },
    configureServer(server) {
      // a new or edited essay refreshes the index while `npm run dev` is running
      server.watcher.add(ESSAYS)
      const refresh = (file: string) => {
        if (!file.startsWith(ESSAYS)) return
        const mod = server.moduleGraph.getModuleById('\0' + ID)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', refresh).on('change', refresh).on('unlink', refresh)
    },
  }
}

const NOTES = resolve(__dirname, 'src/content/notes')
const NOTE_IMAGES = resolve(__dirname, 'public/notes')
const noteSources = () =>
  readdirSync(NOTES)
    .filter((f) => f.endsWith('.md'))
    .map((f) => ({ slug: f.replace(/\.md$/, ''), raw: readFileSync(resolve(NOTES, f), 'utf8') }))
const drawings = () =>
  Object.fromEntries(
    readdirSync(NOTES)
      .filter((f) => f.endsWith('.svg'))
      .map((f) => [f, readFileSync(resolve(NOTES, f), 'utf8')]),
  )
// rendered once, and again only when a file changed
let rendered: { key: string; notes: Note[] } | undefined
const readNotes = () => {
  const key = readdirSync(NOTES).map((f) => f + statSync(resolve(NOTES, f)).mtimeMs).join()
  if (rendered?.key !== key)
    rendered = { key, notes: renderNotes(noteSources(), existsSync(NOTE_IMAGES) ? readdirSync(NOTE_IMAGES) : [], drawings()) }
  return rendered.notes
}

// The published Obsidian notes, in parts, so that opening one note does not download them all:
//   virtual:note-index     title, folder and tags, for the search palette
//   virtual:notes          the same with headings, dates and links, for the notes pages
//   virtual:note-topics    the topics Home introduces, with a few titles each
//   virtual:note-text      the plain text, for the search box in the notes pages
//   virtual:note-bodies    one import per note, each giving the HTML of that note
const HOME_TOPICS = ['IT Risk', 'Security', 'Programming', 'Networking/CCNA']

function notes(): Plugin {
  const parts: Record<string, () => string> = {
    'note-index': () => json(readNotes().map(({ slug, title, folder, tags }) => ({ slug, title, folder, tags }))),
    notes: () => json(readNotes().map(({ html: _html, text: _text, ...entry }) => entry)),
    'note-topics': () =>
      json(
        HOME_TOPICS.map((folder) => {
          const all = readNotes().filter((n) => n.folder === folder && !isIndex(n))
          return { label: folder.split('/').pop(), count: all.length, notes: all.slice(0, 4).map((n) => ({ slug: n.slug, title: splitDay(n.title).name })) }
        }).filter((t) => t.count),
      ),
    'note-text': () => json(Object.fromEntries(readNotes().map((n) => [n.slug, n.text]))),
    'note-bodies': () => `export default {${readNotes().map((n) => `${JSON.stringify(n.slug)}: () => import('virtual:note-body/${n.slug}')`)}}`,
  }
  const json = (data: unknown) => `export default ${JSON.stringify(data)}`
  return {
    name: 'notes',
    resolveId: (id) => (id.startsWith('virtual:note-body/') || Object.hasOwn(parts, id.replace(/^virtual:/, '')) ? '\0' + id : undefined),
    load(id) {
      if (!id.startsWith('\0virtual:note')) return
      for (const f of readdirSync(NOTES)) this.addWatchFile(resolve(NOTES, f))
      const name = id.slice('\0virtual:'.length)
      const slug = name.match(/^note-body\/(.+)/)?.[1]
      return slug ? json(readNotes().find((n) => n.slug === slug)?.html) : parts[name]?.()
    },
  }
}

// After the build, writes dist/<page>/index.html for every page and essay: the same app,
// but with that page's title, description, canonical URL and link-preview tags already in
// the <head>. Link previews (LINE, Facebook, X) don't run JavaScript, so without this every
// shared link would show the home page's preview. The static host serves these files
// before the SPA fallback in vercel.json.
function pageHeads(): Plugin {
  let outDir = 'dist'
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const setMeta = (html: string, attr: 'name' | 'property', key: string, value: string) => {
    const re = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`)
    const tag = `<meta ${attr}="${key}" content="${esc(value)}" />`
    return re.test(html) ? html.replace(re, `$1${esc(value)}$2`) : html.replace('  </head>', `    ${tag}\n  </head>`)
  }
  type Head = { path: string; title: string; description: string; image?: string; article?: ArticleMeta }
  const render = (base: string, h: Head) => {
    const url = SITE + h.path
    let html = base
      .replace(/<title>[^<]*<\/title>/, `<title>${esc(tabTitle(h.title))}</title>`)
      .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
    html = setMeta(html, 'name', 'description', h.description)
    html = setMeta(html, 'property', 'og:title', h.title)
    html = setMeta(html, 'property', 'og:description', h.description)
    html = setMeta(html, 'property', 'og:url', url)
    if (h.image) {
      html = setMeta(html, 'property', 'og:image', SITE + h.image)
      html = setMeta(html, 'name', 'twitter:image', SITE + h.image)
    }
    if (h.article) {
      const a = h.article
      html = setMeta(html, 'property', 'og:type', 'article')
      html = setMeta(html, 'property', 'og:locale', 'th_TH')
      html = setMeta(html, 'property', 'article:published_time', a.date)
      html = html.replace('<html lang="en">', '<html lang="th">')
      const ld = {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: a.title,
        alternativeHeadline: a.enTitle,
        description: a.abstract,
        datePublished: a.date,
        inLanguage: 'th',
        keywords: a.tags.join(', '),
        url,
        image: h.image ? SITE + h.image : undefined,
        author: { '@type': 'Person', name: 'Tanadol Langputeh', url: SITE + '/' },
      }
      html = html.replace(
        '  </head>',
        `    <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n  </head>`,
      )
    }
    return html
  }
  return {
    name: 'page-heads',
    apply: 'build',
    configResolved(c) {
      outDir = resolve(c.root, c.build.outDir)
    },
    closeBundle() {
      const base = readFileSync(resolve(outDir, 'index.html'), 'utf8')
      const heads: Head[] = Object.entries(PAGES)
        .filter(([path]) => path !== '/')
        .map(([path, m]) => ({ path, ...m }))
      for (const a of readEssays()) {
        const name = a.cover?.match(/^\/articles\/covers\/([^/]+)\.\w+$/)?.[1]
        heads.push({
          path: `/article/${a.slug}`,
          title: a.title,
          description: a.abstract,
          image: name ? `/articles/covers/og/${name}.jpg` : undefined,
          article: a,
        })
      }
      for (const src of noteSources()) {
        const n = parseNote(src)
        heads.push({ path: `/notes/${n.slug}`, title: n.title, description: noteText(n) })
      }
      for (const h of heads) {
        const dir = resolve(outDir, '.' + h.path)
        mkdirSync(dir, { recursive: true })
        writeFileSync(resolve(dir, 'index.html'), render(base, h))
      }
    },
  }
}

// The text fonts of the first screen start loading with the HTML instead of after the CSS, so
// the words don't change shape once the page is already showing.
function preloadFonts(): Plugin {
  return {
    name: 'preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (_html, { bundle }) =>
        Object.keys(bundle ?? {})
          .filter((f) => /ibm-plex-sans-latin-(400|600|700)-normal.*\.woff2$/.test(f))
          .map((f) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: '/' + f, crossorigin: '' }, injectTo: 'head' as const })),
    },
  }
}

// Serves the Elysia API (api/index.ts) from the Vite dev and preview servers. On Vercel the
// same handler runs as a function.
function apiServer(): Plugin {
  const handle: Connect.NextHandleFunction = async (req, res, next) => {
    if (!req.url?.startsWith('/api/')) return next()
    if (req.method !== 'GET') return void res.writeHead(405).end()
    try {
      const out = await api(new Request(new URL(req.url, 'http://localhost')))
      res.writeHead(out.status, Object.fromEntries(out.headers))
      res.end(await out.text())
    } catch (e) {
      next(e)
    }
  }
  return {
    name: 'api-server',
    configureServer: (server) => void server.middlewares.use(handle),
    configurePreviewServer: (server) => void server.middlewares.use(handle),
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), articleIndex(), notes(), preloadFonts(), pageHeads(), apiServer()],
})
