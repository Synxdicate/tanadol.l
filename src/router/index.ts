import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import Home from '../components/Home.vue'
import { findArticle } from '../data/articleIndex'
import { preloadCover } from '../data/coverImages'
import { loadBody } from '../data/noteBodies'
import { PAGES, SITE, tabTitle } from '../data/pages'

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'Home', component: Home, meta: PAGES['/'] },
  { path: '/home', redirect: '/' },
  { path: '/about', name: 'About', component: () => import('../components/About.vue'), meta: PAGES['/about'] },
  { path: '/project', name: 'Projects', component: () => import('../components/Project.vue'), meta: PAGES['/project'] },
  { path: '/projects', redirect: '/project' },
  { path: '/project/kao', name: 'CaseKao', component: () => import('../components/CaseKao.vue'), meta: PAGES['/project/kao'] },
  { path: '/article', name: 'Article', component: () => import('../components/Article.vue'), meta: PAGES['/article'] },
  { path: '/article/:slug', name: 'ArticleDetail', component: () => import('../components/ArticleDetail.vue'), meta: { title: 'Article' } },
  {
    path: '/notes',
    component: () => import('../components/NotesLayout.vue'),
    children: [
      { path: '', name: 'Notes', component: () => import('../components/Notes.vue'), meta: PAGES['/notes'] },
      { path: ':slug', name: 'NoteDetail', component: () => import('../components/NoteDetail.vue'), meta: { title: 'Notes' } },
    ],
  },
  { path: '/books', name: 'Books', component: () => import('../components/Books.vue'), meta: PAGES['/books'] },
  { path: '/resume', name: 'Resume', component: () => import('../components/Resume.vue'), meta: PAGES['/resume'] },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: () => import('../components/NotFound.vue'), meta: { title: 'Not found' } },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, saved) {
    if (saved) return saved
    if (to.path === from.path && !to.hash && to.query.view === from.query.view) return false // only a filter changed
    if (to.hash) return { el: to.hash, top: 90 }
    return { top: 0 }
  },
})

// one meta description per page (essays set their own from the abstract)
export const setDescription = (text: string) => {
  let tag = document.querySelector<HTMLMetaElement>('meta[name="description"]')
  if (!tag) {
    tag = document.createElement('meta')
    tag.name = 'description'
    document.head.appendChild(tag)
  }
  tag.content = text
}

const setCanonical = (path: string) => {
  const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (link) link.href = SITE + (path === '/' ? '/' : path.replace(/\/$/, ''))
}

// keyboard and screen-reader users continue from the new page, not from the old link
router.afterEach((to, from) => {
  if (from.matched.length && to.path !== from.path && !to.hash) document.getElementById('main')?.focus({ preventScroll: true })
})

router.afterEach((to) => {
  if (to.name !== 'NotFound') setCanonical(to.path)
  if (to.meta.description) setDescription(to.meta.description as string)
  if (to.name === 'ArticleDetail' || to.name === 'NoteDetail') return // those pages set their own title
  const title = to.meta.title as string | undefined
  document.title = title ? tabTitle(title) : 'Tanadol Langputeh'
})

// After a new deploy, a tab that was opened earlier still asks for the old page chunks
// (their file names change every build) and the lazy import fails. Recover by loading
// the destination fresh — once, so a genuinely broken page can't cause a reload loop.
const RELOAD_KEY = 'chunk-reload'
const isChunkError = (err: unknown) =>
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Loading chunk/i.test(
    String((err as Error)?.message ?? err),
  )
const reloadOnce = (path: string) => {
  try {
    if (sessionStorage.getItem(RELOAD_KEY) === path) return false
    sessionStorage.setItem(RELOAD_KEY, path)
  } catch {
    /* storage blocked: still try once */
  }
  window.location.assign(path)
  return true
}

router.onError((err, to) => {
  if (isChunkError(err)) reloadOnce(to.fullPath)
})

// Vite also reports failed preloads of chunk dependencies. It fires before the router
// commits the navigation, so remember where the visitor was going and reload there.
let pendingPath: string | null = null
// essay pages: fetch the cover (the page's largest image) in parallel with the page's code
router.beforeEach((to) => {
  if (to.name === 'article-detail' || /^\/article\/[^/]+$/.test(to.path)) preloadCover(findArticle(String(to.params.slug ?? ''))?.cover)
})

// a note's text is fetched alongside the page's code, and the page opens once both are here
router.beforeEach((to) => {
  if (to.name === 'NoteDetail') loadBody(String(to.params.slug)).catch(() => {})
})
router.beforeResolve(async (to) => {
  if (to.name === 'NoteDetail') await loadBody(String(to.params.slug))
})

router.beforeEach((to) => {
  pendingPath = to.fullPath
})
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  reloadOnce(pendingPath ?? window.location.pathname + window.location.search)
})

// a successful navigation clears the guard, so the next deploy can recover again
router.afterEach(() => {
  try {
    sessionStorage.removeItem(RELOAD_KEY)
  } catch {
    /* ignore */
  }
})

// ---------- prefetch every page when the browser is idle ----------
// Page code is split per route; fetching it ahead makes menu clicks instant.
router.isReady().then(() => {
  const idle =
    (window as Window & { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback ??
    ((cb: () => void) => setTimeout(cb, 1500))
  idle(() => {
    for (const r of routes.flatMap((r) => [r, ...(r.children ?? [])])) {
      if (typeof r.component === 'function') (r.component as () => Promise<unknown>)().catch(() => {})
    }
  })
})

export default router
