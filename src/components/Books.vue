<script setup lang="ts">
// The reading list: every book as a cover with its title, grouped by category.
// /books?book=<title> (from the search palette) jumps to that book and marks it.
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import FilterBar from './FilterBar.vue'
import { useFilterQuery } from '../filterQuery'
import { books, CATEGORIES, type Book } from '../data/books'

type StatusFilter = 'All' | Book['status']
const STATUSES: StatusFilter[] = ['All', 'Reading', 'Completed']
const status = useFilterQuery('status', STATUSES)
const count = (s: StatusFilter) => (s === 'All' ? books.length : books.filter((b) => b.status === s).length)

const shelves = computed(() =>
  CATEGORIES.map((name) => ({
    name,
    books: books.filter((b) => b.category === name && (status.value === 'All' || b.status === status.value)),
  })).filter((s) => s.books.length),
)

// a cover that fails to load leaves its plain frame with the title in it
const failed = ref(new Set<string>())
const onError = (title: string) => (failed.value = new Set(failed.value).add(title))

const route = useRoute()
const marked = ref('')
const openFromQuery = async () => {
  const b = books.find((x) => x.title === route.query.book)
  marked.value = b?.title ?? ''
  if (!b) return
  if (b.status !== status.value) status.value = 'All'
  await nextTick()
  document.querySelector(`[data-title="${CSS.escape(b.title)}"]`)?.scrollIntoView({ block: 'center' })
}
onMounted(openFromQuery)
watch(() => route.query.book, openFromQuery)
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1 class="page-title">Bookshelf</h1>
    </header>

    <FilterBar v-model="status" :options="STATUSES" :count="count" :text="(s) => (s === 'Completed' ? 'Finished' : s)" label="Filter books by reading status" />

    <section v-for="shelf in shelves" :key="shelf.name" class="shelf">
      <div class="section-head">
        <h2 class="section-label">{{ shelf.name }}</h2>
      </div>
      <ul>
        <li v-for="b in shelf.books" :key="b.title" :data-title="b.title" :class="{ marked: marked === b.title }">
          <div class="cover">
            <span v-if="!b.coverArt || failed.has(b.title)" aria-hidden="true">{{ b.title }}</span>
            <img v-else :src="b.coverArt" alt="" loading="lazy" @error="onError(b.title)" />
          </div>
          <h3>{{ b.title }}</h3>
          <p>{{ b.author }}</p>
          <p v-if="b.status === 'Completed'" class="done">Finished</p>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.shelf {
  margin-bottom: 3.5rem;
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 1.75rem 1.25rem;
}

.cover {
  aspect-ratio: 2 / 3;
  display: grid;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: var(--placeholder);
  overflow: hidden;
}

.cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover span {
  padding: 0.75rem;
  text-align: center;
  font-size: 0.8rem;
  color: var(--ink-2);
}

.marked .cover {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}

h3 {
  margin: 0.7rem 0 0.15rem;
  font-size: 0.9rem;
  font-weight: 600;
  line-height: 1.4;
}

li p {
  margin: 0;
  font-size: 0.8rem;
  color: var(--muted);
}

li .done {
  color: var(--accent-text);
}
</style>
