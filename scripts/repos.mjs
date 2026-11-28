// Snapshots the last push date of every public repo into src/data/repoActivity.json, so the
// Projects page can say when each project was last worked on. Runs before every build via the
// "prebuild" npm script. Set GITHUB_TOKEN to lift the 60 calls/hour unauthenticated limit.
// If GitHub can't be reached, the committed snapshot is kept as it is and the build goes on.
import { writeFileSync } from 'node:fs'

const USER = 'Synxdicate'
const OUT = new URL('../src/data/repoActivity.json', import.meta.url)

try {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-build' }
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  const res = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100`, {
    headers,
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const repos = await res.json()
  const pushed = Object.fromEntries(
    repos
      .map((r) => [r.name.toLowerCase(), r.pushed_at])
      .sort(([a], [b]) => a.localeCompare(b)),
  )
  writeFileSync(OUT, JSON.stringify(pushed, null, 2) + '\n')
  console.log(`repos: ${repos.length} push dates`)
} catch (e) {
  console.warn(`repos: kept the committed snapshot (${e.message})`)
}
