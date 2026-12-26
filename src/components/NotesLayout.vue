<script setup lang="ts">
// The frame of every notes page. The list on the left stays in place while the page beside it changes.
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import notes from 'virtual:notes'
import { around, isIndex, topics } from '../data/noteTopics'
import NotePreview from './NotePreview.vue'
import '../noteBody.css'

const route = useRoute()
const folders = topics(notes)
const current = computed(() => notes.find((n) => n.slug === route.params.slug))

// the current note's folder is always open; the others stay as the visitor left them
const opened = ref(new Set<string>())
watch(current, (n) => n && opened.value.add(n.folder), { immediate: true })
const toggle = (folder: string, e: Event) => {
  if ((e.target as HTMLDetailsElement).open) opened.value.add(folder)
  else opened.value.delete(folder)
}

// title matches first, then notes that mention the words, with the text around them
const query = ref('')
const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return []
  return notes
    .map((n) => {
      const at = n.text.toLowerCase().indexOf(q)
      const inTitle = n.title.toLowerCase().includes(q)
      const snippet = inTitle ? '' : around(n.text, q)
      return { n, inTitle, snippet, hit: inTitle || at >= 0 }
    })
    .filter((r) => r.hit)
    .sort((a, b) => Number(b.inTitle) - Number(a.inTitle))
})

// on phones the list folds away above the page
const wide = window.matchMedia('(min-width: 800px)').matches
const listOpen = ref(wide)

// keep the current note in sight in a long list, without scrolling the page
const side = ref<HTMLElement | null>(null)
const showCurrent = async () => {
  await nextTick()
  const link = side.value?.querySelector<HTMLElement>('.router-link-exact-active')
  if (!wide || !link || !side.value) return
  const box = side.value.getBoundingClientRect()
  const at = link.getBoundingClientRect()
  if (at.top < box.top || at.bottom > box.bottom) side.value.scrollTop += at.top - box.top - box.height / 2
}
onMounted(showCurrent)
watch(
  () => route.path,
  () => {
    listOpen.value = wide
    showCurrent()
  },
)
</script>

<template>
  <div class="page layout">
    <details ref="side" class="side" :open="listOpen" @toggle.self="listOpen = ($event.target as HTMLDetailsElement).open">
      <summary>Search and browse notes</summary>
      <nav aria-label="Notes">
        <input v-model="query" class="find" type="search" placeholder="Search notes" aria-label="Search notes" />
        <template v-if="query.trim()">
          <p class="count" role="status">{{ results.length }} {{ results.length === 1 ? 'note' : 'notes' }} found</p>
          <ul>
            <li v-for="r in results" :key="r.n.slug">
              <router-link :to="`/notes/${r.n.slug}`" lang="th">
                {{ r.n.title }}<span v-if="r.snippet" class="snippet">{{ r.snippet }}</span>
              </router-link>
            </li>
          </ul>
        </template>
        <template v-else>
          <router-link to="/notes" class="home">All topics</router-link>
          <details v-for="f in folders" :key="f.folder" :open="opened.has(f.folder)" @toggle="toggle(f.folder, $event)">
            <summary>{{ f.label }}</summary>
            <ul>
              <li v-for="n in f.notes" :key="n.slug">
                <router-link :to="`/notes/${n.slug}`" lang="th">{{ isIndex(n) ? 'Overview' : n.title }}</router-link>
              </li>
            </ul>
          </details>
        </template>
      </nav>
    </details>
    <router-view />
    <NotePreview />
  </div>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr);
  gap: 2.25rem;
  align-items: start;
}

.side {
  position: sticky;
  top: 84px;
  max-height: calc(100dvh - 108px);
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;
  font-size: 0.85rem;
}

.side > summary {
  display: none;
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

.find {
  width: 100%;
  margin-bottom: 0.6rem;
  padding: 0.5rem 0.7rem;
  border: 1px solid color-mix(in srgb, var(--ink) 50%, transparent);
  border-radius: 6px;
  background: var(--card);
  color: var(--ink);
  font: inherit;
}

.find::placeholder,
.count {
  color: var(--muted);
}

.count {
  margin: 0 0 0.5rem;
}

summary,
.home {
  display: block;
  padding: 0.4rem 0;
  font-weight: 600;
  cursor: pointer;
}

summary {
  display: list-item;
}

.home.router-link-exact-active,
.home:hover {
  color: var(--accent-text);
}

li a {
  display: block;
  padding: 0.35rem 0 0.35rem 0.8rem;
  border-left: 2px solid var(--line);
  line-height: 1.5;
  color: var(--ink-3);
}

li a:hover {
  color: var(--ink);
}

li a.router-link-exact-active {
  border-left-color: var(--accent);
  color: var(--ink);
  font-weight: 600;
}

.snippet {
  display: block;
  font-size: 0.8rem;
  font-weight: 400;
  color: var(--muted);
  overflow-wrap: break-word;
}

@media (max-width: 799px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.75rem;
  }
  .side {
    position: static;
    max-height: none;
    padding: 0 1rem;
    border: 1px solid var(--line);
    border-radius: 8px;
    font-size: 0.95rem;
  }
  .side > summary {
    display: list-item;
    padding: 0.75rem 0;
  }
  summary,
  .side a {
    min-height: 44px;
    align-content: center;
  }
  .find {
    font-size: 1rem;
  }
}
</style>
