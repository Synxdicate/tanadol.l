<script setup lang="ts">
import { computed, ref } from 'vue'
import { PROJECT_AREAS, projects, type ProjectArea } from '../data/profile'
import ProjectArt from './ProjectArt.vue'
import pushedAt from '../data/repoActivity.json'

type P = (typeof projects)[number]
// last push to the project's repo (snapshotted from GitHub at build time by scripts/repos.mjs);
const PUSHED = pushedAt as Record<string, string>
const updated = (p: P) => {
  const repo = p.github?.replace(/\/$/, '').split('/').pop()?.toLowerCase()
  const iso = repo && PUSHED[repo]
  if (!iso) return null
  const d = new Date(iso)
  return {
    iso,
    label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
  }
}

type AreaFilter = 'All' | ProjectArea
const area = ref<AreaFilter>('All')
const inArea = (a: AreaFilter) => (a === 'All' ? projects : projects.filter((p) => p.area === a))
const featured = computed(() => inArea(area.value).filter((p) => p.featured))
const others = computed(() => inArea(area.value).filter((p) => !p.featured))

// every project keeps one number site-wide, whatever the filter shows
const num = (p: P) => String(projects.indexOf(p) + 1).padStart(2, '0')
const AREA_CLASS: Record<ProjectArea, string> = {
  Security: 'a-sec',
  Web: 'a-web',
  'Embedded & IoT': 'a-iot',
  'Tools & Labs': 'a-lab',
}
const linkLabel = (p: P) => (p.demo ? 'Open live' : 'View code')
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1 class="page-title">Projects</h1>
      <p class="page-subtitle">Software I've built and systems I've secured: web apps, an internal PKI, security tooling and IoT.</p>
    </header>

    <div class="chips-bar" role="tablist" aria-label="Filter projects">
      <button
        v-for="a in (['All', ...PROJECT_AREAS] as AreaFilter[])"
        :key="a"
        role="tab"
        :aria-selected="area === a"
        :class="['chip-btn', { active: area === a }]"
        @click="area = a"
      >
        {{ a }} <span class="count font-mono">{{ inArea(a).length }}</span>
      </button>
    </div>

    <div v-if="featured.length" class="section-head">
      <h2 class="section-label">/ Featured</h2>
      <span class="section-note font-mono">{{ featured.length }} flagship builds</span>
    </div>
    <section v-if="featured.length" class="featured">
      <article v-for="(p, i) in featured" :key="p.name" v-reveal="i * 80" class="card feature">
        <div class="feature-head">
          <div class="index-row font-mono">
            <span :class="['num', AREA_CLASS[p.area]]">{{ num(p) }}</span>
            <span class="area">{{ p.area }}</span>
          </div>
          <span class="kind font-mono">{{ p.kind }}</span>
          <h2>{{ p.name }}</h2>
          <p class="desc">{{ p.desc }}</p>
        </div>
        <ProjectArt :name="p.name" class="art" />
        <ul v-if="p.highlights" class="highlights">
          <li v-for="h in p.highlights" :key="h">{{ h }}</li>
        </ul>
        <div class="feature-foot">
          <div class="chips"><span v-for="s in p.stack" :key="s" class="chip">{{ s }}</span></div>
          <div class="links">
            <time v-if="updated(p)" :datetime="updated(p)!.iso" class="updated font-mono">
              Updated {{ updated(p)!.label }}
            </time>
            <router-link v-if="p.caseStudy" :to="p.caseStudy" class="link case-link">
              <i class="pi pi-book" aria-hidden="true"></i> Case study
            </router-link>
            <a v-if="p.github" :href="p.github" target="_blank" rel="noopener noreferrer" class="link">
              <i class="pi pi-github"></i> Code
            </a>
            <a v-if="p.demo" :href="p.demo" target="_blank" rel="noopener noreferrer" class="link">
              <i class="pi pi-external-link"></i> Live
            </a>
          </div>
        </div>
      </article>
    </section>

    <div v-if="others.length" class="section-head">
      <h2 class="section-label">{{ featured.length ? '/ More' : `/ ${area}` }}</h2>
      <span class="section-note font-mono">{{ others.length }} {{ others.length === 1 ? 'project' : 'projects' }}</span>
    </div>
    <section v-reveal.stagger class="lineup dim-group">
      <a
        v-for="p in others"
        :key="p.name"
        :href="p.demo || p.github"
        target="_blank"
        rel="noopener noreferrer"
        class="cell"
      >
        <div class="index-row font-mono">
          <span :class="['num', AREA_CLASS[p.area]]">{{ num(p) }}</span>
          <span class="area">{{ p.area }}</span>
        </div>
        <span v-if="p.kind.toLowerCase() !== p.area.toLowerCase()" class="kind font-mono">{{ p.kind }}</span>
        <h3>{{ p.name }}</h3>
        <p class="desc">{{ p.desc }}</p>
        <ul class="tags font-mono" aria-label="Stack">
          <li v-for="t in p.stack" :key="t">{{ t }}</li>
        </ul>
        <span class="cell-foot font-mono">
          <span class="go">{{ linkLabel(p) }} <i class="pi pi-arrow-up-right" aria-hidden="true"></i></span>
          <time v-if="updated(p)" :datetime="updated(p)!.iso" class="updated">
            {{ updated(p)!.label }}
          </time>
        </span>
      </a>
    </section>
  </div>
</template>

<style scoped>
.chips-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin: -0.75rem 0 2rem;
}

.chip-btn {
  font-family: var(--font-sans);
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--ink-2);
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 0.4rem 0.85rem;
  transition: color 0.2s, border-color 0.2s, background 0.2s;
}

.chip-btn:hover {
  border-color: var(--accent);
  color: var(--accent-text);
}

.chip-btn.active {
  background: var(--ink);
  border-color: var(--ink);
  color: var(--bg);
}

.count {
  font-size: 0.75rem;
  margin-left: 0.15rem;
}

.featured {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  margin-bottom: 4rem;
}

.feature {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  grid-template-areas:
    'head art'
    'list art'
    'foot foot';
  gap: 1.5rem 2.5rem;
  padding: 2rem;
}

.feature:hover {
  border-color: rgba(235, 94, 40, 0.5);
  background: var(--card-hover);
}

.kind {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--accent-text);
  font-weight: 600;
}

.feature h2,
.small h3 {
  margin: 0.35rem 0 0.6rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.feature h2 {
  font-size: 1.5rem;
}

.small h3 {
  font-size: 1.15rem;
}

.desc {
  color: var(--ink-2);
  font-size: 0.9rem;
  line-height: 1.65;
  margin: 0;
}

.feature-head {
  grid-area: head;
}

.art {
  grid-area: art;
  align-self: center;
}

.feature-foot {
  grid-area: foot;
}

.highlights {
  grid-area: list;
  margin: 0;
  padding-left: 1.1rem;
  font-size: 0.86rem;
  color: var(--ink-3);
  line-height: 1.7;
  align-self: start;
}

.highlights li::marker {
  color: var(--accent-text);
}

.feature-foot {
  grid-column: 1 / -1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
  padding-top: 1.25rem;
  border-top: 1px solid var(--line);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem 1.25rem;
}

.link {
  font-size: 0.78rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.link:hover {
  color: var(--accent-text);
}

/* the write-up on this site gets the accent, the outbound links stay neutral */
.case-link {
  color: var(--accent-text);
}

/* index row: number badge coloured by area, area name on the right */
.index-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--muted);
}

.num {
  padding: 0.15rem 0.4rem;
  border-radius: 3px;
  color: #fff;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.a-sec {
  background: var(--area-sec);
}

.a-web {
  background: var(--area-web);
}

.a-iot {
  background: var(--area-iot);
}

.a-lab {
  background: var(--area-lab);
}

/* the lineup: cells share hairline borders like a spec sheet (each cell's outline fills
   the 1px gap, so neighbours draw one line; an unfilled last row leaves no empty boxes) */
.lineup {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1px;
  border: 1px solid var(--line);
  border-radius: 14px;
  overflow: hidden;
  background: var(--card);
}

.cell {
  display: flex;
  flex-direction: column;
  padding: 1.4rem 1.4rem 1.2rem;
  outline: 1px solid var(--line);
  background: var(--card);
  transition: background 0.25s var(--ease), opacity 0.25s var(--ease);
}

.cell:hover {
  background: var(--card-hover);
}

.cell h3 {
  margin: 0.3rem 0 0.5rem;
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.cell .desc {
  font-size: 0.85rem;
  flex: 1;
  margin-bottom: 1rem;
}

.tags {
  list-style: none;
  margin: 0 0 1.1rem;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}

.tags li {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ink-3);
  padding: 0.1rem 0.4rem;
  border: 1px solid var(--line);
  border-radius: 3px;
}

.go {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--muted);
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.go .pi {
  font-size: 0.6rem;
  transition: transform 0.25s var(--ease);
}

.cell:hover .go {
  color: var(--accent-text);
}

.cell:hover .go .pi {
  transform: translate(2px, -2px);
}

/* when the repo was last pushed */
.cell-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
}

.updated {
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  color: var(--muted);
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .feature {
    grid-template-areas:
      'head'
      'art'
      'list'
      'foot';
    grid-template-columns: 1fr;
    padding: 1.5rem;
  }
}
</style>
