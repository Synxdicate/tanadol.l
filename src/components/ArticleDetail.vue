<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { articles, findArticle, readMinutes as readTime } from '../data/articles'
import ArticleCover from './ArticleCover.vue'
import { setDescription } from '../router'
import { getProgress, saveProgress } from '../data/readingProgress'

const route = useRoute()
const article = computed(() => findArticle(String(route.params.slug)))
const others = computed(() => articles.filter((a) => a.slug !== article.value?.slug))

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

const readMinutes = computed(() => (article.value ? readTime(article.value) : 1))

// footnote markers become links to the notes list (and back)
const linkNotes = (html: string) =>
  html.replace(/<sup>(\d+)<\/sup>/g, '<sup><a href="#fn-$1" id="ref-$1" class="fn-ref" aria-label="Note $1">$1</a></sup>')

watchEffect(() => {
  if (article.value) setDescription(article.value.abstract)
  // the router skips titles for this route, so set one for both outcomes
  document.title = article.value ? `${article.value.title} · Tanadol L.` : 'Not found · Tanadol L.'
})

// reading progress bar
const progress = ref(0)
const onScroll = () => {
  const h = document.documentElement
  const max = h.scrollHeight - h.clientHeight
  progress.value = max > 0 ? Math.min(1, h.scrollTop / max) : 0
}
onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})
onUnmounted(() => window.removeEventListener('scroll', onScroll))

// ---------- remember where the visitor stopped, and offer to continue from there ----------
// Measured over the essay text only (not the notes and bibliography underneath).
const proseEl = () => reader.value?.querySelector<HTMLElement>('.prose') ?? null
const proseRead = () => {
  const el = proseEl()
  if (!el) return 0
  const r = el.getBoundingClientRect()
  return Math.min(1, Math.max(0, (window.innerHeight * 0.6 - r.top) / r.height))
}
const resumeAt = ref(0)
let saveTimer = 0
const onReadScroll = () => {
  if (resumeAt.value && window.scrollY > 300) resumeAt.value = 0 // started reading: drop the offer
  clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    const slug = article.value?.slug
    const f = proseRead()
    if (slug && f > 0.03) saveProgress(slug, f)
  }, 400)
}
const continueReading = () => {
  const el = proseEl()
  const f = resumeAt.value
  resumeAt.value = 0
  if (!el) return
  const top = el.getBoundingClientRect().top + window.scrollY + f * el.offsetHeight - window.innerHeight * 0.6
  window.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}
onMounted(() => {
  const saved = article.value ? getProgress(article.value.slug) : 0
  if (saved > 0.05 && saved < 1 && window.scrollY < 100) resumeAt.value = saved
  window.addEventListener('scroll', onReadScroll, { passive: true })
})
onUnmounted(() => {
  window.removeEventListener('scroll', onReadScroll)
  clearTimeout(saveTimer)
})

// ---------- reading size (A− / A+), remembered per visitor ----------
const SIZES = [0.95, 1.08, 1.2, 1.34] // rem
const sizeIndex = ref(1)
try {
  const saved = Number(localStorage.getItem('prose-size'))
  if (saved >= 0 && saved < SIZES.length) sizeIndex.value = saved
} catch {
  /* storage blocked: default size */
}
const setSize = (d: number) => {
  sizeIndex.value = Math.min(SIZES.length - 1, Math.max(0, sizeIndex.value + d))
  try {
    localStorage.setItem('prose-size', String(sizeIndex.value))
  } catch {
    /* ignore */
  }
}

// ---------- share / copy link ----------
const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // older browsers / blocked clipboard API: copy through a temporary text field
    const ta = Object.assign(document.createElement('textarea'), { value: text, readOnly: true })
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
}

const copied = ref(false)
const share = async () => {
  const url = window.location.origin + window.location.pathname
  const nav = navigator as Navigator & { share?: (d: { title: string; url: string }) => Promise<void> }
  if (nav.share && window.matchMedia('(hover: none)').matches) {
    try {
      await nav.share({ title: article.value?.title ?? document.title, url })
      return
    } catch {
      /* cancelled: fall back to copying */
    }
  }
  await copyText(url)
  copied.value = true
  setTimeout(() => (copied.value = false), 1800)
}

// ---------- footnote previews: hover / focus / tap a number to read the note in place ----------
const reader = ref<HTMLElement | null>(null)
const note = ref<{ n: number; text: string; x: number; y: number; below: boolean } | null>(null)
let hideTimer = 0
const showNote = (refEl: HTMLElement) => {
  const n = Number(refEl.textContent)
  const text = article.value?.notes[n - 1]
  if (!text || !reader.value) return
  clearTimeout(hideTimer)
  const r = refEl.getBoundingClientRect()
  const host = reader.value.getBoundingClientRect()
  const below = r.top < 170 // not enough room above: open underneath
  // keep the card inside the reading column
  const x = Math.min(Math.max(r.left + r.width / 2 - host.left, 140), host.width - 140)
  note.value = { n, text, x, y: (below ? r.bottom : r.top) - host.top, below }
}
const hideNoteSoon = () => {
  clearTimeout(hideTimer)
  hideTimer = window.setTimeout(() => (note.value = null), 180)
}
const keepNote = () => clearTimeout(hideTimer)
const refFrom = (e: Event) => (e.target as Element | null)?.closest<HTMLElement>('.fn-ref') ?? null
const onProseOver = (e: Event) => {
  const el = refFrom(e)
  if (el && window.matchMedia('(hover: hover)').matches) showNote(el)
}
const onProseOut = (e: Event) => {
  if (refFrom(e)) hideNoteSoon()
}
const onProseFocus = (e: Event) => {
  const el = refFrom(e)
  if (el) showNote(el)
}
// touch: first tap opens the preview, a second tap on the same number jumps to the note.
// Track taps separately: on phones a tap also focuses the link first, and that focus
// already opens the preview — so "preview is open" alone can't mean "second tap".
let tappedRef = 0
const onProseClick = (e: MouseEvent) => {
  const el = refFrom(e)
  if (!el || window.matchMedia('(hover: hover)').matches) return
  const n = Number(el.textContent)
  if (tappedRef !== n) {
    e.preventDefault()
    tappedRef = n
    showNote(el)
  } else {
    tappedRef = 0
  }
}
const onDocTap = (e: Event) => {
  if (note.value && !(e.target as Element).closest('.fn-ref, .note-pop')) {
    note.value = null
    tappedRef = 0
  }
}
onMounted(() => document.addEventListener('pointerdown', onDocTap))
onUnmounted(() => document.removeEventListener('pointerdown', onDocTap))

// ---------- share row at the end of the essay ----------
const pageUrl = () => window.location.origin + window.location.pathname
const shareTargets = computed(() => {
  if (!article.value) return []
  const url = encodeURIComponent(pageUrl())
  const text = encodeURIComponent(article.value.title)
  return [
    { label: 'LINE', href: `https://social-plugins.line.me/lineit/share?url=${url}` },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${url}` },
    { label: 'X', href: `https://twitter.com/intent/tweet?text=${text}&url=${url}` },
  ]
})
const linkCopied = ref(false)
const copyLink = async () => {
  await copyText(pageUrl())
  linkCopied.value = true
  window.setTimeout(() => (linkCopied.value = false), 1800)
}

// ---------- quote: select a passage of the essay → copy it with the title and link ----------
const quote = ref<{ text: string; x: number; y: number; below: boolean } | null>(null)
const quoteCopied = ref(false)
let selTimer = 0
const onSelection = () => {
  clearTimeout(selTimer)
  selTimer = window.setTimeout(() => {
    const sel = window.getSelection()
    const text = sel && !sel.isCollapsed ? sel.toString().replace(/\s+/g, ' ').trim() : ''
    const prose = reader.value?.querySelector('.prose')
    if (!sel || text.length < 6 || text.length > 800 || !prose || !reader.value || !prose.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      quote.value = null
      return
    }
    const r = sel.getRangeAt(0).getBoundingClientRect()
    const host = reader.value.getBoundingClientRect()
    // phones draw their own copy/select menu above the selection, so ours goes underneath
    const below = window.matchMedia('(hover: none)').matches || r.top < 90
    const x = Math.min(Math.max(r.left + r.width / 2 - host.left, 90), host.width - 90)
    quote.value = { text, x, y: (below ? r.bottom : r.top) - host.top, below }
    quoteCopied.value = false
  }, 180)
}
const copyQuote = async () => {
  if (!quote.value || !article.value) return
  const url = window.location.origin + window.location.pathname
  await copyText(`“${quote.value.text}”\n— ${article.value.title}\n${url}`)
  quoteCopied.value = true
  window.setTimeout(() => (quote.value = null), 1200)
}
onMounted(() => document.addEventListener('selectionchange', onSelection))
onUnmounted(() => {
  document.removeEventListener('selectionchange', onSelection)
  clearTimeout(selTimer)
})
</script>

<template>
  <div v-if="article" ref="reader" class="page reader">
    <div class="progress no-print" :style="{ transform: `scaleX(${progress})` }" aria-hidden="true"></div>

    <div class="top-bar no-print">
      <router-link to="/article" class="back font-mono"><i class="pi pi-arrow-left"></i> All articles</router-link>
      <div class="tools">
        <div class="sizer" role="group" aria-label="Text size">
          <button class="tool" :disabled="sizeIndex === 0" aria-label="Smaller text" @click="setSize(-1)">A−</button>
          <button class="tool" :disabled="sizeIndex === SIZES.length - 1" aria-label="Larger text" @click="setSize(1)">A+</button>
        </div>
        <button class="tool font-mono" aria-live="polite" @click="share">
          <i :class="['pi', copied ? 'pi-check' : 'pi-link']"></i> {{ copied ? 'Copied' : 'Share' }}
        </button>
        <a v-if="article.pdf" :href="article.pdf" :download="`${article.title}.pdf`" class="tool pdf-link font-mono">
          <i class="pi pi-download"></i> PDF
        </a>
      </div>
    </div>

    <div class="hero-wrap">
      <ArticleCover :slug="article.slug" class="hero-cover" />
      <p v-if="article.coverCredit" class="credit font-mono">{{ article.coverCredit }}</p>
    </div>

    <header class="head">
      <div class="meta font-mono">
        <span class="course">{{ article.course }}</span>
        <time :datetime="article.date">{{ formatDate(article.date) }}</time>
        <span>{{ readMinutes }} min read</span>
      </div>
      <h1 class="title" lang="th">{{ article.title }}</h1>
      <p class="en-title">{{ article.enTitle }}</p>
      <div class="chips">
        <span v-for="t in article.tags" :key="t" class="chip">{{ t }}</span>
      </div>
    </header>

    <article
      class="prose"
      lang="th"
      :style="{ '--prose-size': SIZES[sizeIndex] + 'rem' }"
      @mouseover="onProseOver"
      @mouseout="onProseOut"
      @focusin="onProseFocus"
      @focusout="hideNoteSoon"
      @click="onProseClick"
    >
      <template v-for="(b, i) in article.blocks" :key="i">
        <h2 v-if="b.type === 'h'" v-html="linkNotes(b.text)"></h2>
        <p v-else-if="b.type === 'lead'" class="lead" v-html="linkNotes(b.text)"></p>
        <p v-else v-html="linkNotes(b.text)"></p>
      </template>
    </article>

    <div class="share-row no-print font-mono" role="group" aria-label="Share this essay">
      <span class="share-label">Share</span>
      <button class="share-btn" aria-live="polite" @click="copyLink">
        <i :class="['pi', linkCopied ? 'pi-check' : 'pi-link']"></i> {{ linkCopied ? 'Copied' : 'Copy link' }}
      </button>
      <a v-for="t in shareTargets" :key="t.label" :href="t.href" target="_blank" rel="noopener noreferrer" class="share-btn">
        {{ t.label }} <i class="pi pi-arrow-up-right"></i>
      </a>
    </div>

    <!-- continue where you left off -->
    <Transition name="pop">
      <div v-if="resumeAt" class="resume-pill no-print" role="status">
        <button class="resume-go font-mono" @click="continueReading">
          <i class="pi pi-bookmark-fill"></i> Continue reading · {{ Math.round(resumeAt * 100) }}%
        </button>
        <button class="resume-x" aria-label="Start from the beginning" @click="resumeAt = 0">
          <i class="pi pi-times"></i>
        </button>
      </div>
    </Transition>

    <!-- quote a selected passage -->
    <Transition name="pop">
      <button
        v-if="quote"
        :class="['quote-pop font-mono', { below: quote.below }]"
        :style="{ left: quote.x + 'px', top: quote.y + 'px' }"
        aria-live="polite"
        @pointerdown.prevent
        @click="copyQuote"
      >
        <i :class="['pi', quoteCopied ? 'pi-check' : 'pi-copy']"></i>
        {{ quoteCopied ? 'Copied with link' : 'Copy quote' }}
      </button>
    </Transition>

    <!-- footnote preview -->
    <Transition name="pop">
      <div
        v-if="note"
        :class="['note-pop', { below: note.below }]"
        :style="{ left: note.x + 'px', top: note.y + 'px' }"
        role="note"
        lang="th"
        @mouseenter="keepNote"
        @mouseleave="hideNoteSoon"
      >
        <span class="np-n font-mono">{{ note.n }}</span>
        <span class="np-text">{{ note.text }}</span>
        <a :href="`#fn-${note.n}`" class="np-jump font-mono" @click="note = null">all notes ↓</a>
      </div>
    </Transition>

    <section class="notes" lang="th">
      <h2 class="section-label">/ เชิงอรรถ</h2>
      <ol>
        <li v-for="(n, i) in article.notes" :id="`fn-${i + 1}`" :key="i">
          {{ n }} <a :href="`#ref-${i + 1}`" class="fn-back" aria-label="Back to text">↩</a>
        </li>
      </ol>
    </section>

    <section v-if="article.bibliography.length" class="notes" lang="th">
      <h2 class="section-label">/ บรรณานุกรม</h2>
      <ul>
        <li v-for="b in article.bibliography" :key="b">{{ b }}</li>
      </ul>
    </section>

    <footer class="author">
      <span class="font-mono">Written by</span> ธนดล หลังปูเต๊ะ — Tanadol Langputeh
    </footer>

    <nav v-if="others.length" class="more no-print">
      <p class="section-label">/ Read next</p>
      <router-link v-for="o in others" :key="o.slug" :to="`/article/${o.slug}`" class="card next">
        <span class="next-title" lang="th">{{ o.title }}</span>
        <i class="pi pi-arrow-right"></i>
      </router-link>
    </nav>
  </div>

  <div v-else class="page missing">
    <h1 class="page-title">Not found</h1>
    <p>This article doesn't exist.</p>
    <router-link to="/article" class="btn btn-primary">All articles</router-link>
  </div>
</template>

<style scoped>
.reader {
  max-width: 720px;
}

.progress {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--accent);
  transform-origin: 0 50%;
  z-index: 150;
}

.tools {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.sizer {
  display: inline-flex;
  border: 1px solid var(--line);
  border-radius: 6px;
  overflow: hidden;
}

.sizer .tool {
  border: none;
  border-radius: 0;
}

.sizer .tool + .tool {
  border-left: 1px solid var(--line);
}

.tool {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--muted);
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 6px;
  padding: 0.4rem 0.7rem;
  transition: color 0.2s, border-color 0.2s;
}

.tool:hover:not(:disabled) {
  color: var(--accent-text);
  border-color: var(--accent);
}

.tool:disabled {
  opacity: 0.4;
}

/* footnote preview card */
.reader {
  position: relative;
}

.share-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin: 2.5rem 0 0;
  padding-top: 1.25rem;
  border-top: 1px dashed var(--line);
}

.share-label {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--muted);
  margin-right: 0.4rem;
}

.share-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.35rem 0.65rem;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ink-2);
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 4px;
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s;
}

.share-btn .pi {
  font-size: 0.65rem;
}

.share-btn:hover {
  border-color: var(--accent);
  color: var(--accent-text);
}

.resume-pill {
  position: fixed;
  left: 50%;
  bottom: calc(1.25rem + env(safe-area-inset-bottom, 0px));
  z-index: 130; /* above the cat (110) and the record player (120) */
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  padding: 0.3rem;
  border-radius: 999px;
  background: var(--ink);
  box-shadow: 0 14px 34px var(--shadow);
}

/* phones: sit above the record player and the cat's walking line */
@media (max-width: 640px) {
  .resume-pill {
    bottom: calc(6rem + env(safe-area-inset-bottom, 0px));
  }
}

.resume-go,
.resume-x {
  border: none;
  background: none;
  color: var(--bg);
  cursor: pointer;
  border-radius: 999px;
}

.resume-go {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.9rem;
  font-size: 0.78rem;
  font-weight: 600;
  white-space: nowrap;
}

.resume-x {
  width: 2rem;
  height: 2rem;
  font-size: 0.75rem;
  opacity: 0.75;
}

.resume-go:hover,
.resume-x:hover {
  background: color-mix(in srgb, var(--bg) 14%, transparent);
  opacity: 1;
}

.quote-pop {
  position: absolute;
  z-index: 21;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.45rem 0.8rem;
  border: none;
  border-radius: 999px;
  background: var(--ink);
  color: var(--bg);
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  box-shadow: 0 10px 28px var(--shadow);
  transform: translate(-50%, calc(-100% - 10px));
}

.quote-pop.below {
  transform: translate(-50%, 12px);
}

.quote-pop:hover {
  background: var(--accent-text);
}

.note-pop {
  position: absolute;
  z-index: 20;
  width: min(320px, calc(100vw - 32px));
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.25rem 0.6rem;
  padding: 0.8rem 0.95rem;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 10px;
  box-shadow: 0 16px 40px var(--shadow);
  font-size: 0.85rem;
  line-height: 1.7;
  color: var(--ink-2);
  transform: translate(-50%, calc(-100% - 10px));
}

.note-pop.below {
  transform: translate(-50%, 12px);
}

.np-n {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--accent-text);
  padding-top: 0.15rem;
}

.np-jump {
  grid-column: 2;
  justify-self: end;
  font-size: 0.75rem;
  color: var(--muted);
}

.np-jump:hover {
  color: var(--accent-text);
}

.pop-enter-active,
.pop-leave-active {
  transition: opacity 0.15s ease;
}
.pop-enter-from,
.pop-leave-to {
  opacity: 0;
}

.hero-wrap {
  margin: 0 0 2.25rem;
}

.credit {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
  color: var(--muted);
  text-align: right;
}

@media (min-width: 900px) {
  /* let the cover break out a little wider than the text column */
  .hero-wrap {
    margin-left: -60px;
    margin-right: -60px;
  }
}

.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.back,
.pdf-link {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.75rem;
  color: var(--muted);
}

.pdf-link {
  border: 1px solid var(--line);
  border-radius: 6px;
  padding: 0.4rem 0.75rem;
  font-weight: 600;
}

.back:hover,
.pdf-link:hover {
  color: var(--accent-text);
  border-color: var(--accent);
}

@media print {
  .prose :deep(.fn-ref) {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 2px;
    color: #000;
  }
  .prose .lead {
    border-color: #000;
  }
  .course {
    color: #000;
  }
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem 1rem; /* spacing separates the items, so a wrapped line never starts or ends with a dot */
  font-size: 0.75rem;
  color: var(--muted);
  margin-bottom: 1rem;
}

.course {
  color: var(--accent-text);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.title {
  font-family: var(--font-serif-th);
  font-size: clamp(1.7rem, 4.5vw, 2.4rem);
  line-height: 1.45;
  font-weight: 700;
  margin: 0 0 0.5rem;
}

.en-title {
  color: var(--ink-3);
  font-style: italic;
  margin: 0 0 1.25rem;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.head {
  padding-bottom: 2rem;
  margin-bottom: 2.5rem;
  border-bottom: 1px solid var(--line);
}

.prose {
  font-family: var(--font-serif-th);
  font-size: var(--prose-size, 1.08rem);
  transition: font-size 0.25s var(--ease);
  line-height: 2;
  color: var(--ink-2);
}

.prose p {
  margin: 0 0 1.4rem;
  text-indent: 2em;
}

.prose .lead {
  text-indent: 0;
  font-size: 1.3rem;
  line-height: 1.7;
  color: var(--ink);
  font-weight: 600;
  border-left: 3px solid var(--accent);
  padding-left: 1.25rem;
  margin: 0 0 2.25rem;
}

.prose h2 {
  font-family: var(--font-sans);
  font-size: 1.3rem;
  color: var(--ink);
  margin: 3rem 0 1.25rem;
}

.prose :deep(.fn-ref) {
  color: var(--accent-text);
  font-family: var(--font-mono);
  font-size: 0.7em;
  font-weight: 600;
  padding: 0 0.1em;
  scroll-margin-top: 110px;
}

.prose :deep(sup) {
  line-height: 0;
}

.notes {
  margin-top: 3.5rem;
  padding-top: 2rem;
  border-top: 1px solid var(--line);
}

.notes ol,
.notes ul {
  margin: 0;
  padding-left: 1.5rem;
  font-size: 0.86rem;
  line-height: 1.8;
  color: var(--ink-3);
}

.notes li {
  scroll-margin-top: 110px;
  padding: 0.1rem 0;
  border-radius: 4px;
  transition: background 0.4s;
}

.notes li:target {
  background: var(--accent-soft);
}

.notes li::marker {
  color: var(--accent-text);
  font-family: var(--font-mono);
  font-size: 0.8em;
}

.fn-back {
  text-decoration: underline;
  text-underline-offset: 2px;
  color: var(--accent-text);
  margin-left: 0.25rem;
}

.author {
  margin: 3rem 0;
  font-size: 0.9rem;
  color: var(--ink-3);
}

.author .font-mono {
  font-size: 0.75rem;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin-right: 0.5rem;
}

.more .section-label {
  margin-bottom: 1rem;
}

.next {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 1.25rem 1.5rem;
  margin-bottom: 0.75rem;
}

.next-title {
  font-weight: 600;
  line-height: 1.6;
}

.next:hover .pi {
  color: var(--accent-text);
}

.missing {
  text-align: center;
  padding-top: 3rem;
}

.missing p {
  color: var(--muted);
  margin: 1rem 0 2rem;
}

@media (max-width: 640px) {
  .prose {
    font-size: 1rem;
    line-height: 1.9;
  }
}
</style>
