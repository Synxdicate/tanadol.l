// The site's small API, written with Elysia and deployed as one Vercel Function.
// vercel.json sends every /api/* request here; `npm run dev` and `npm run preview` serve it
// through the apiServer() plugin in vite.config.ts.
//
// GET /api/github/recent: the latest public repos. GitHub allows 60 unauthenticated calls an
// hour per IP, which visitors behind one campus or office network share, so the site asks
// GitHub once and caches the answer for everyone.
import { Elysia, t } from 'elysia'
import type { Repo } from '../src/data/repo'

const USER = 'Synxdicate'
const SKIP = new Set(['test', 'Synxdicate', 'synxdicate.github.io'])
const LIMIT = 4
const FRESH_MS = 10 * 60 * 1000

// Only these fields leave the server: Elysia drops anything the schema doesn't list.
const RepoSchema = t.Object({
  name: t.String(),
  html_url: t.String(),
  description: t.Nullable(t.String()),
  language: t.Nullable(t.String()),
  pushed_at: t.String(),
  stargazers_count: t.Number(),
})

type GithubRepo = Repo & { fork: boolean }

async function fetchRecent(): Promise<Repo[]> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'portfolio-api',
  }
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  const res = await fetch(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=12`, {
    headers,
    signal: AbortSignal.timeout(6000),
  })
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`)
  const all = (await res.json()) as GithubRepo[]
  return all.filter((r) => !r.fork && !SKIP.has(r.name)).slice(0, LIMIT)
}

export function createApi(load: () => Promise<Repo[]> = fetchRecent, now: () => number = Date.now) {
  // The CDN cache is keyed by the full URL, so ?x=1, ?x=2… would get past it. This second
  // cache keeps such requests from using up the GitHub quota.
  let cached: { at: number; repos: Repo[] } | null = null
  let pending: Promise<Repo[]> | null = null

  const recent = () => {
    if (cached && now() - cached.at < FRESH_MS) return Promise.resolve(cached.repos)
    pending ??= load()
      .then((repos) => {
        cached = { at: now(), repos }
        return repos
      })
      .finally(() => {
        pending = null
      })
    return pending
  }

  return new Elysia({ prefix: '/api' })
    .onError(({ code, set }) => {
      set.headers['cache-control'] = 'no-store'
      if (code === 'NOT_FOUND') {
        set.status = 404
        return { error: 'Not found' }
      }
      set.status = 500
      return { error: 'Something went wrong' }
    })
    .get(
      '/github/recent',
      async ({ set, status }) => {
        try {
          const repos = await recent()
          set.headers['cache-control'] = 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400'
          return repos
        } catch (e) {
          console.error('github/recent:', e instanceof Error ? e.message : e)
          // an older list is still better than none, but it must not be cached for long
          if (cached) {
            set.headers['cache-control'] = 'public, max-age=60'
            return cached.repos
          }
          set.headers['cache-control'] = 'no-store'
          return status(502, { error: 'GitHub is unavailable' })
        }
      },
      { response: { 200: t.Array(RepoSchema), 502: t.Object({ error: t.String() }) } },
    )
}

const api = createApi()

// Vercel's web-standard handler; the API is read-only, so GET is the only method exported.
export const GET = (request: Request) => api.handle(request)
