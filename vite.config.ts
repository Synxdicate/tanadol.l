import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArticle, toMeta, type ArticleMeta } from './src/data/parseArticle'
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
      for (const h of heads) {
        const dir = resolve(outDir, '.' + h.path)
        mkdirSync(dir, { recursive: true })
        writeFileSync(resolve(dir, 'index.html'), render(base, h))
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), articleIndex(), pageHeads()],
})
