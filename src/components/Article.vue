<script setup lang="ts">
import { computed } from 'vue'
import { articles, readMinutes } from '../data/articleIndex'
import { profile } from '../data/profile'
import FilterBar from './FilterBar.vue'
import { useFilterQuery } from '../filterQuery'
import ArticleCover from './ArticleCover.vue'
import { getProgress } from '../data/readingProgress'

const allTags = ['All', ...new Set(articles.flatMap((a) => a.tags))]
const selectedTag = useFilterQuery('tag', allTags)
const shown = computed(() =>
  selectedTag.value === 'All' ? articles : articles.filter((a) => a.tags.includes(selectedTag.value)),
)

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1 class="page-title">Articles</h1>
    </header>

    <FilterBar v-model="selectedTag" :options="allTags" label="Filter essays by subject" />

    <div class="feed">
      <router-link v-for="a in shown" :key="a.slug" :to="`/article/${a.slug}`" class="row">
        <ArticleCover :slug="a.slug" compact class="thumb" />
        <div class="body">
          <div class="meta">
            <span class="cat">{{ a.course }}</span>
            <time :datetime="a.date">{{ formatDate(a.date) }}</time>
            <span class="mins">{{ readMinutes(a) }} min read</span>
            <span v-if="getProgress(a.slug) === 1" class="read-state done"><i class="pi pi-check"></i> Read</span>
            <span v-else-if="getProgress(a.slug) > 0.05" class="read-state">
              <span class="read-bar" aria-hidden="true"><span :style="{ width: getProgress(a.slug) * 100 + '%' }"></span></span>
              {{ Math.round(getProgress(a.slug) * 100) }}% read
            </span>
          </div>
          <h2 class="title" lang="th">{{ a.title }}</h2>
          <p class="en">{{ a.enTitle }}</p>
          <p class="abstract" lang="th">{{ a.abstract }}</p>
          <div class="foot">
            <div class="chips"><span v-for="t in a.tags" :key="t" class="chip">{{ t }}</span></div>
            <span class="read">อ่านบทความ <i class="pi pi-arrow-right"></i></span>
          </div>
        </div>
      </router-link>
    </div>

    <p class="blog-note">
      <a :href="profile.links.blog" target="_blank" rel="noopener noreferrer">Blog <i class="pi pi-arrow-up-right"></i></a>
      · <a href="/rss.xml">RSS <i class="pi pi-rss"></i></a>
    </p>
  </div>
</template>

<style scoped>
.feed {
  display: flex;
  flex-direction: column;
}

.row {
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  gap: 2rem;
  align-items: start;
  padding: 2.25rem 0;
  border-bottom: 1px solid var(--line);
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.9rem;
  font-size: 0.8rem;
  color: var(--muted);
}

.read-state {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  white-space: nowrap;
  color: var(--accent-text);
}

.read-state .pi {
  font-size: 0.65rem;
}

.read-bar {
  width: 2.5rem;
  height: 3px;
  border-radius: 2px;
  background: var(--line);
  overflow: hidden;
}

.read-bar span {
  display: block;
  height: 100%;
  background: var(--accent);
}

.meta time,
.meta .mins {
  white-space: nowrap;
}

.cat {
  color: var(--accent-text);
  font-weight: 600;
}

.title {
  font-family: var(--font-serif-th);
  font-size: 1.45rem;
  line-height: 1.55;
  margin: 0.5rem 0 0.25rem;
}

.en {
  font-style: italic;
  color: var(--ink-3);
  font-size: 0.88rem;
  margin: 0 0 0.9rem;
}

.abstract {
  color: var(--ink-2);
  font-size: 0.95rem;
  line-height: 1.85;
  max-width: 72ch;
  margin: 0 0 1.25rem;
}

.foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.read {
  font-size: 0.85rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.read .pi {
  font-size: 0.8rem;
}

.row:hover .title,
.row:hover .read {
  color: var(--accent-text);
}

.blog-note {
  margin-top: 2.5rem;
  font-size: 0.85rem;
  color: var(--muted);
}

.blog-note a {
  color: var(--ink);
  font-weight: 700;
}

.blog-note a:hover {
  color: var(--accent-text);
}

@media (max-width: 720px) {
  .row {
    grid-template-columns: 1fr;
    gap: 1.25rem;
  }
}
</style>
