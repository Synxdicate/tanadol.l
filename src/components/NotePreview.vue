<script setup lang="ts">
// Obsidian's page preview: rest the pointer on a link to a note and its opening shows beside it.
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import notes from 'virtual:notes'
import { loadBody, noteBody } from '../data/noteBodies'
import { isIndex } from '../data/noteTopics'

const WIDTH = 340
const HEIGHT = 260
const LINKS = '.note-body a[href^="/notes/"], .panel a[href^="/notes/"], .steps a'

const route = useRoute()
const slug = ref('')
const place = ref({ left: '0', top: '0' })
const note = computed(() => notes.find((n) => n.slug === slug.value))
// the ids already belong to the page underneath
const html = computed(() => noteBody(slug.value).replace(/ id="[^"]*"/g, ''))

let timer = 0
let link: Element | null = null
const hide = () => {
  clearTimeout(timer)
  link = null
  slug.value = ''
}
const show = async (a: Element) => {
  const n = notes.find((x) => x.slug === a.getAttribute('href')?.slice(7).split('#')[0])
  if (!a.isConnected || !n || isIndex(n) || n.slug === route.params.slug) return
  await loadBody(n.slug).catch(() => {})
  if (a !== link || !a.isConnected || !noteBody(n.slug)) return // the pointer has moved on
  const r = a.getBoundingClientRect()
  const panel = a.closest('.panel')?.getBoundingClientRect()
  // beside the panel, so the graph stays in view; under the link (or above it) elsewhere
  const beside = panel && panel.left > WIDTH + 24
  const below = r.bottom + 8 + HEIGHT < innerHeight
  const top = beside ? r.top - 20 : below ? r.bottom + 8 : r.top - 8 - HEIGHT
  const left = beside ? panel.left - WIDTH - 12 : r.left
  place.value = {
    left: `${Math.max(12, Math.min(left, innerWidth - WIDTH - 24))}px`,
    top: `${Math.max(72, Math.min(top, innerHeight - HEIGHT - 12))}px`,
  }
  slug.value = n.slug
}
const onOver = (e: PointerEvent) => {
  if (e.pointerType !== 'mouse' || e.buttons) return
  const a = (e.target as Element).closest?.(LINKS) ?? null
  if (a === link) return
  hide()
  link = a
  if (a) timer = window.setTimeout(() => show(a), 350)
}

// capture: the graph keeps its own pointer events from bubbling
const events = ['pointerdown', 'scroll', 'keydown'] as const
onMounted(() => {
  document.addEventListener('pointerover', onOver)
  for (const e of events) window.addEventListener(e, hide, { passive: true, capture: true })
})
onUnmounted(() => {
  hide()
  document.removeEventListener('pointerover', onOver)
  for (const e of events) window.removeEventListener(e, hide, { capture: true })
})
watch(() => route.fullPath, hide)
</script>

<template>
  <!-- a glimpse for the mouse only; the link itself says where it goes -->
  <Teleport to="body">
    <div v-if="note" class="preview" :style="place" aria-hidden="true" inert>
      <p class="title" lang="th">{{ note.title }}</p>
      <div class="note-body" lang="th" v-html="html"></div>
    </div>
  </Teleport>
</template>

<style scoped>
.preview {
  position: fixed;
  z-index: 50;
  width: 340px;
  max-height: 260px;
  padding: 0.9rem 1.1rem;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
  box-shadow: 0 6px 24px rgb(0 0 0 / 0.12);
  overflow: hidden;
  pointer-events: none;
}

.title {
  margin: 0 0 0.5rem;
  font-weight: 600;
  line-height: 1.5;
}

.note-body {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.65;
}

.note-body :deep(:is(h2, h3, h4, h5)) {
  margin: 0.8rem 0 0.3rem;
  font-size: 0.9rem;
}

.note-body :deep(:is(p, ul, ol, pre)) {
  margin-bottom: 0.5rem;
}

.note-body :deep(.copy) {
  display: none;
}
</style>
