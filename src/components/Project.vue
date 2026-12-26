<script setup lang="ts">
import { computed } from 'vue'
import { PROJECT_AREAS, projects, type ProjectArea } from '../data/profile'
import FilterBar from './FilterBar.vue'
import { useFilterQuery } from '../filterQuery'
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
const AREAS: AreaFilter[] = ['All', ...PROJECT_AREAS]
const area = useFilterQuery('area', AREAS)
const inArea = (a: AreaFilter) => (a === 'All' ? projects : projects.filter((p) => p.area === a))
const featured = computed(() => inArea(area.value).filter((p) => p.featured))
const others = computed(() => inArea(area.value).filter((p) => !p.featured))

const linkLabel = (p: P) => (p.demo ? 'Open live' : 'View code')
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1 class="page-title">Projects</h1>
    </header>

    <FilterBar v-model="area" :options="AREAS" :count="(a) => inArea(a).length" label="Filter projects by area" />

    <div v-if="featured.length" class="section-head">
      <h2 class="section-label">Featured</h2>
    </div>
    <section v-if="featured.length" class="featured">
      <article v-for="p in featured" :key="p.name" class="card feature">
        <div class="feature-head">
          <span class="kind">{{ p.kind }}</span>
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
            <time v-if="updated(p)" :datetime="updated(p)!.iso" class="updated">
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
      <h2 class="section-label">{{ featured.length ? 'More' : area }}</h2>
    </div>
    <section class="lineup">
      <a
        v-for="p in others"
        :key="p.name"
        :href="p.demo || p.github"
        target="_blank"
        rel="noopener noreferrer"
        class="cell"
      >
        <span class="kind">{{ p.kind }}</span>
        <h3>{{ p.name }}</h3>
        <p class="desc">{{ p.desc }}</p>
        <ul class="tags" aria-label="Stack">
          <li v-for="t in p.stack" :key="t">{{ t }}</li>
        </ul>
        <span class="cell-foot">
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

.kind {
  font-size: 0.8rem;
  color: var(--accent-text);
  font-weight: 600;
}

.feature h2,
.feature h2 {
  font-size: 1.5rem;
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
  font-size: 0.8rem;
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

/* the lineup: cells share hairline borders like a spec sheet (each cell's outline fills
   the 1px gap, so neighbours draw one line; an unfilled last row leaves no empty boxes) */
.lineup {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1px;
  border: 1px solid var(--line);
  border-radius: 8px;
  overflow: hidden;
  background: var(--card);
}

.cell {
  display: flex;
  flex-direction: column;
  padding: 1.4rem 1.4rem 1.2rem;
  outline: 1px solid var(--line);
  background: var(--card);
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
  font-size: 0.8rem;
  color: var(--ink-3);
  padding: 0.1rem 0.4rem;
  border: 1px solid var(--line);
  border-radius: 3px;
}

.go {
  font-size: 0.8rem;
  color: var(--muted);
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.go .pi {
  font-size: 0.6rem;
}

.cell:hover .go {
  color: var(--accent-text);
}

/* when the repo was last pushed */
.cell-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
}

.updated {
  font-size: 0.8rem;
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
