<script setup lang="ts">
// "Recently pushed": the latest public repos, from the site's own API (api/index.ts), which
// asks GitHub and caches the answer for every visitor. Also kept for 30 minutes in
// sessionStorage, and the section quietly hides itself if the API can't be reached.
import { onMounted, ref } from 'vue'
import type { Repo } from '../data/repo'
import { profile, projects } from '../data/profile'

// Most repos have no description on GitHub, so borrow the one written for the Projects page
// (matched by repository name); this site's own repo gets a fixed line.
const LOCAL_DESC: Record<string, string> = Object.fromEntries(
  projects
    .filter((p) => p.github)
    .map((p) => [p.github!.replace(/\/$/, '').split('/').pop()!.toLowerCase(), p.desc]),
)
LOCAL_DESC['tanadol.l'] = 'This website: Vue 3 + TypeScript portfolio with essays, a reading list and a small Elysia API.'
const describe = (r: { name: string; description: string | null }) => r.description || LOCAL_DESC[r.name.toLowerCase()] || ''

const CACHE_KEY = 'gh-recent'

const repos = ref<Repo[]>([])
const state = ref<'loading' | 'ready' | 'failed'>('loading')

const ago = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  const units: [number, string][] = [
    [31536000, 'year'],
    [2592000, 'month'],
    [604800, 'week'],
    [86400, 'day'],
    [3600, 'hour'],
    [60, 'minute'],
  ]
  for (const [sec, name] of units) {
    const n = Math.floor(s / sec)
    if (n >= 1) return `${n} ${name}${n > 1 ? 's' : ''} ago`
  }
  return 'just now'
}

onMounted(async () => {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null')
    if (cached && Date.now() - cached.t < 30 * 60 * 1000) {
      repos.value = cached.repos
      state.value = 'ready'
      return
    }
  } catch {
    /* no cache */
  }
  try {
    const res = await fetch('/api/github/recent')
    if (!res.ok) throw new Error(String(res.status))
    repos.value = (await res.json()) as Repo[]
    state.value = repos.value.length ? 'ready' : 'failed'
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), repos: repos.value }))
    } catch {
      /* ignore */
    }
  } catch {
    state.value = 'failed'
  }
})
</script>

<template>
  <section v-if="state !== 'failed'" class="gh" aria-label="Recently pushed on GitHub">
    <div class="section-head">
      <h2 class="section-label">Recently pushed</h2>
      <a :href="profile.links.github" target="_blank" rel="noopener noreferrer" class="more-link">All repositories</a>
    </div>
    <ul class="list" :aria-busy="state === 'loading'">
      <template v-if="state === 'loading'">
        <li v-for="i in 4" :key="i" class="card row skeleton" aria-hidden="true"><span></span><span></span></li>
      </template>
      <li v-for="r in repos" v-else :key="r.name">
        <a :href="r.html_url" target="_blank" rel="noopener noreferrer" class="card row">
          <span class="name">
            <i class="pi pi-github"></i>
            {{ r.name }}
          </span>
          <span v-if="describe(r)" class="desc">{{ describe(r) }}</span>
          <span class="meta">
            <span v-if="r.language" class="lang">
              {{ r.language }}
            </span>
            <span v-if="r.stargazers_count" class="stars"><i class="pi pi-star"></i> {{ r.stargazers_count }}</span>
            <time :datetime="r.pushed_at">{{ ago(r.pushed_at) }}</time>
          </span>
        </a>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.gh {
  margin-bottom: 4.5rem;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.9rem;
}

.row {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  height: 100%;
  padding: 1.1rem 1.25rem;
}

.name {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 700;
  color: var(--ink);
}

.name .pi {
  font-size: 0.85rem;
  color: var(--muted);
}

.row:hover .name {
  color: var(--accent-text);
}

.desc {
  font-size: 0.85rem;
  color: var(--ink-3);
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.meta {
  margin-top: auto;
  padding-top: 0.35rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem 1rem;
  font-size: 0.8rem;
  color: var(--muted);
}

.lang,
.stars {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.skeleton {
  min-height: 104px;
  gap: 0.6rem;
}

.skeleton span {
  display: block;
  height: 10px;
  border-radius: 4px;
  background: var(--line);
}

.skeleton span:first-child {
  width: 40%;
}

.skeleton span:last-child {
  width: 75%;
}

@media (max-width: 640px) {
  .list {
    grid-template-columns: 1fr;
  }
}
</style>
