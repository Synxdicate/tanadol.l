<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import notes from 'virtual:notes'
import { setDescription } from '../router'
import NoteGraph from './NoteGraph.vue'
import NoteRows from './NoteRows.vue'
import { localGraph } from '../data/noteGraph'
import { isIndex } from '../data/noteTopics'
import { noteBody } from '../data/noteBodies'
import { noteText } from '../data/noteText'

const route = useRoute()
const router = useRouter()
const note = computed(() => notes.find((n) => n.slug === route.params.slug))
const backlinks = computed(() => notes.filter((n) => note.value?.backlinks.includes(n.slug)))
const graph = computed(() => localGraph(notes, String(route.params.slug)))
const toc = computed(() => (index.value ? [] : (note.value?.toc ?? [])).filter((t) => t.level <= 3))

// a note that only lists its folder shows that list with what each note covers
const index = computed(() => !!note.value && isIndex(note.value))

const changed = computed(() => {
  const date = note.value?.updated ?? note.value?.written
  if (!date || index.value) return
  const text = new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  return { date, text, label: note.value?.updated ? 'Updated' : 'Written' }
})

// notes before and after this one in its folder
const siblings = computed(() => notes.filter((n) => n.folder === note.value?.folder))
const step = (d: number) => {
  const i = siblings.value.findIndex((n) => n.slug === note.value?.slug)
  return i < 0 ? undefined : siblings.value[i + d]
}
const previous = computed(() => step(-1))
const next = computed(() => step(1))

// the outline marks the section being read
const section = ref('')
const onScroll = () => {
  const passed = toc.value.filter((t) => (document.getElementById(t.id)?.getBoundingClientRect().top ?? Infinity) < 120)
  section.value = passed.at(-1)?.id ?? ''
}
onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
onUnmounted(() => window.removeEventListener('scroll', onScroll))
watch(() => route.params.slug, () => (section.value = ''))

watchEffect(() => {
  if (route.name !== 'NoteDetail') return
  document.title = `${note.value?.title ?? 'Not found'} · Tanadol L.`
  if (note.value) setDescription(noteText(note.value))
})

// a wide drawing at its full size
const large = ref<HTMLDialogElement | null>(null)
watch(() => route.params.slug, () => large.value?.close())

// links inside the note's HTML change page without a reload
const onClick = (e: MouseEvent) => {
  const copy = (e.target as Element).closest('.copy')
  if (copy) {
    const code = copy.parentElement!.querySelector('code')!.textContent
    navigator.clipboard.writeText(code).then(
      () => {
        copy.textContent = 'Copied'
        setTimeout(() => (copy.textContent = 'Copy'), 1500)
      },
      () => {},
    )
    return
  }
  const enlarge = (e.target as Element).closest('.enlarge')
  if (enlarge) {
    large.value!.querySelector('.canvas')!.replaceChildren(enlarge.parentElement!.querySelector('svg')!.cloneNode(true))
    large.value!.showModal()
    return
  }
  const a = (e.target as Element).closest('a')
  const href = a?.getAttribute('href')
  if (!href?.startsWith('/notes/') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  router.push(href)
}
</script>

<template>
  <div class="columns">
    <article v-if="note" class="note">
      <p class="crumb"><router-link to="/notes">Notes</router-link> / {{ note.folder.split('/').join(' / ') }}</p>
      <h1 class="page-title" lang="th">{{ note.title }}</h1>
      <p v-if="changed" class="changed">{{ changed.label }} <time :datetime="changed.date">{{ changed.text }}</time></p>
      <NoteRows v-if="index" :notes="siblings" class="rows" />
      <div v-else class="note-body" lang="th" @click="onClick" v-html="noteBody(note.slug)"></div>
      <nav v-if="previous || next" class="steps" aria-label="Previous and next note">
        <router-link v-if="previous" :to="`/notes/${previous.slug}`"><span>Previous</span>{{ previous.title }}</router-link>
        <router-link v-if="next" :to="`/notes/${next.slug}`" class="next"><span>Next</span>{{ next.title }}</router-link>
      </nav>
    </article>
    <div v-else class="note">
      <h1 class="page-title">Note not found</h1>
      <p class="page-subtitle">It may have been renamed or unpublished.</p>
      <p><router-link to="/notes" class="all">See all notes</router-link></p>
    </div>

    <dialog ref="large" class="large" aria-label="Drawing at full size">
      <button type="button" class="close" aria-label="Close" title="Close" @click="large?.close()"><i class="pi pi-times"></i></button>
      <div class="canvas" tabindex="0"></div>
    </dialog>

    <aside v-if="note" class="panel" aria-label="About this note">
      <section>
        <h2>Graph</h2>
        <NoteGraph :graph="graph" label="Notes linked to this one" class="local" />
      </section>
      <section v-if="toc.length > 1" class="outline">
        <h2>On this page</h2>
        <ul>
          <li v-for="t in toc" :key="t.id" :class="{ sub: t.level > 2 }">
            <a :href="`#${t.id}`" :aria-current="t.id === section ? 'location' : undefined">{{ t.text }}</a>
          </li>
        </ul>
      </section>
      <section v-if="backlinks.length">
        <h2>Linked from</h2>
        <ul>
          <li v-for="n in backlinks" :key="n.slug"><router-link :to="`/notes/${n.slug}`">{{ n.title }}</router-link></li>
        </ul>
      </section>
    </aside>
  </div>
</template>

<style scoped>
.columns {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 260px;
  gap: 2.25rem;
  align-items: start;
}

.panel {
  position: sticky;
  top: 84px;
  max-height: calc(100dvh - 108px);
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;
  font-size: 0.85rem;
}

.panel ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

.rows {
  margin-top: 1.5rem;
}

.crumb {
  margin: 0 0 0.4rem;
  font-size: 0.85rem;
  color: var(--muted);
}

.large {
  width: calc(100vw - 2rem);
  max-width: none;
  height: calc(100dvh - 2rem);
  max-height: none;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
}

.large::backdrop {
  background: rgb(0 0 0 / 0.5);
}

.large .canvas {
  display: grid;
  width: 100%;
  height: 100%;
  padding-top: 4rem;
  overflow: auto;
}

.large .canvas :deep(svg) {
  margin: auto;
}

.large .close {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  width: 44px;
  height: 44px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--card);
  color: var(--ink);
  cursor: pointer;
}

.changed {
  margin: 0.4rem 0 0;
  font-size: 0.88rem;
  color: var(--muted);
}

.crumb a,
.all {
  color: var(--accent-text);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.local {
  height: 260px;
}

.panel section + section {
  margin-top: 1.5rem;
}

.panel h2 {
  margin: 0 0 0.5rem;
  font-size: 0.85rem;
  font-weight: 600;
}

.panel li a {
  display: block;
  padding: 0.25rem 0;
  line-height: 1.5;
  color: var(--ink-3);
}

.panel li a:hover,
.outline a[aria-current] {
  color: var(--accent-text);
}

.outline .sub {
  padding-left: 0.9rem;
}

.steps {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 3rem;
}

.steps a {
  flex: 1 1 200px;
  padding: 0.8rem 1rem;
  border: 1px solid var(--line);
  border-radius: 8px;
  font-size: 0.92rem;
  font-weight: 600;
}

.steps a:hover {
  border-color: color-mix(in srgb, var(--ink) 35%, transparent);
}

.steps span {
  display: block;
  font-size: 0.8rem;
  font-weight: 400;
  color: var(--muted);
}

.steps .next {
  text-align: right;
}

/* no room for three columns: the panel moves under the note */
@media (max-width: 1060px) {
  .columns {
    grid-template-columns: minmax(0, 1fr);
  }
  .panel {
    position: static;
    max-height: none;
  }
  .local {
    height: 340px;
  }
}

@media (max-width: 799px) {
  .panel {
    font-size: 0.95rem;
  }
  .panel li a {
    min-height: 44px;
    align-content: center;
  }
}
</style>
