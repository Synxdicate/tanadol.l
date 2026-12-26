<script setup lang="ts">
// The notes graph, as in Obsidian: drag a node and the rest follow, drag the background to move
// around, zoom with the buttons, a pinch or the wheel. It moves when it opens and when touched, and rests otherwise.
import { computed, onMounted, onUnmounted, ref, shallowRef, triggerRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { SETTLE, simulate, type Graph, type GraphNode, type SimNode } from '../data/noteGraph'

const props = defineProps<{ graph: Graph; label: string }>()
const router = useRouter()

const host = ref<HTMLElement | null>(null)
const size = ref({ w: 0, h: 0 })
const view = ref({ k: 1, x: 0, y: 0 })
const drawn = shallowRef<ReturnType<typeof simulate> | null>(null)
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const short = (s: string) => (s.length > 24 ? s.slice(0, 23).trimEnd() + '…' : s)
const degree = computed(() => {
  const d = new Map<string, number>()
  for (const id of props.graph.edges.flat()) d.set(id, (d.get(id) ?? 0) + 1)
  return d
})
const radius = (n: GraphNode) => (n.depth === 0 ? 10 : n.slug ? 5 + Math.min(4, Math.sqrt(degree.value.get(n.id) ?? 0)) : 4)

const MIN = 0.3
const MAX = 3
const fit = (nodes: SimNode[]) => {
  if (!nodes.length) return
  const x0 = Math.min(...nodes.map((n) => n.x - n.hw))
  const x1 = Math.max(...nodes.map((n) => n.x + n.hw))
  const y0 = Math.min(...nodes.map((n) => n.y - 14))
  const y1 = Math.max(...nodes.map((n) => n.y + 30))
  const w = size.value.w
  const h = size.value.h - 48 // room for the buttons
  const k = Math.min(1.2, Math.max(MIN, Math.min((w - 16) / (x1 - x0), (h - 16) / (y1 - y0))))
  view.value = { k, x: w / 2 - (k * (x0 + x1)) / 2, y: h / 2 - (k * (y0 + y1)) / 2 }
}

// ---------- opening: the nodes spread out from the middle and settle, as in Obsidian ----------
const opening = ref(false) // names wait until the nodes have mostly found their places
let timer = 0
let frame = 0
const stop = () => {
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  drawn.value?.sim.stop()
}
const play = (s: ReturnType<typeof simulate>) => {
  opening.value = true
  let done = 0
  let last = performance.now()
  const step = (now: number) => {
    // two steps per 60 Hz frame, the same speed on faster and slower screens
    const n = Math.min(SETTLE - done, 5, Math.max(1, Math.round((now - last) / 8)))
    last = now
    s.sim.tick(n)
    done += n
    if (done > 70) opening.value = false
    triggerRef(drawn)
    if (done < SETTLE) frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
}
const build = (animate: boolean) => {
  stop()
  const { w, h } = size.value
  if (!w || !h) return
  const ctx = document.createElement('canvas').getContext('2d')
  if (ctx) ctx.font = `12px ${getComputedStyle(document.documentElement).fontFamily}`
  const make = () => simulate(props.graph, (n) => ({ hw: (ctx?.measureText(short(n.label)).width ?? 80) / 2 + 6, hh: 20 }), w / h)
  const show = (s: ReturnType<typeof simulate>) => {
    s.sim.on('tick', () => triggerRef(drawn))
    drawn.value = s
  }
  // work out the final picture first, in short slices so scrolling and clicks never wait for it:
  // the view is then right from the first frame and does not shift while the nodes spread out
  const final = make()
  let done = 0
  const settle = () => {
    const until = performance.now() + 6
    while (done < SETTLE && performance.now() < until) {
      final.sim.tick()
      done++
    }
    if (done < SETTLE) return void (timer = window.setTimeout(settle))
    fit(final.nodes)
    if (!animate || calm) {
      opening.value = false
      return show(final)
    }
    const live = make()
    show(live)
    play(live)
  }
  settle()
}

let watcher: ResizeObserver | undefined
let sight: IntersectionObserver | undefined
let seen = false // under a long note on a phone, the graph waits until it is scrolled to
onMounted(() => {
  watcher = new ResizeObserver(([e]) => {
    const w = Math.floor(e.contentRect.width)
    const h = Math.floor(e.contentRect.height)
    if (w === size.value.w && h === size.value.h) return
    size.value = { w, h }
    clearTimeout(timer)
    if (seen) timer = window.setTimeout(() => build(!drawn.value))
  })
  watcher.observe(host.value!)
  sight = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting || seen) return
      seen = true
      build(true)
    },
    { threshold: 0.25 },
  )
  sight.observe(host.value!)
})
onUnmounted(() => {
  watcher?.disconnect()
  sight?.disconnect()
  cancelAnimationFrame(zooming)
  stop()
})
watch(() => props.graph, () => {
  active.value = ''
  stop()
  drawn.value = null
  // look again: the new note may start with its graph out of sight
  seen = false
  sight?.unobserve(host.value!)
  sight?.observe(host.value!)
})

// ---------- which links to pick out ----------
const active = ref('')
const near = computed(() => {
  const ids = new Set([active.value])
  for (const [a, b] of props.graph.edges) {
    if (a === active.value) ids.add(b)
    if (b === active.value) ids.add(a)
  }
  return ids
})
// zoomed out, only the main names show, as in Obsidian, and never one over another
const names = computed(() => {
  const { k } = view.value
  const nodes = drawn.value?.nodes ?? []
  if (k >= 0.72) return new Set(nodes.map((n) => n.id))
  const links = (n: SimNode) => degree.value.get(n.id) ?? 0
  const rank = (n: SimNode) => (n.depth === 0 || n.id === active.value ? 1000 : 0) + (n.slug ? 100 : 0) + links(n)
  const wanted = nodes.filter(
    (n) =>
      n.depth === 0 ||
      n.id === active.value ||
      (active.value ? near.value.size <= 8 && near.value.has(n.id) : !n.slug || links(n) > 3),
  )
  const shown: SimNode[] = []
  for (const n of wanted.sort((a, b) => rank(b) - rank(a))) {
    // names are 12px on screen whatever the zoom
    if (shown.every((o) => Math.abs(o.x - n.x) * k > o.hw + n.hw || Math.abs(o.y - n.y) * k > 17)) shown.push(n)
  }
  return new Set(shown.map((n) => n.id))
})

// ---------- moving things ----------
const pointers = new Map<number, { x: number; y: number }>()
let held: SimNode | null = null
let moved = false
let start = { x: 0, y: 0 }
let engaged = false // the wheel scrolls the page until the graph has been clicked

const local = (e: { clientX: number; clientY: number }) => {
  const r = host.value!.getBoundingClientRect()
  return { x: e.clientX - r.left, y: e.clientY - r.top }
}
const zoomAt = (factor: number, x: number, y: number) => {
  const v = view.value
  const k = Math.min(MAX, Math.max(MIN, v.k * factor))
  view.value = { k, x: x - ((x - v.x) * k) / v.k, y: y - ((y - v.y) * k) / v.k }
}
let zooming = 0
const zoom = (factor: number) => {
  cancelAnimationFrame(zooming)
  const [x, y] = [size.value.w / 2, size.value.h / 2]
  if (calm) return zoomAt(factor, x, y)
  const from = performance.now()
  let before = 0
  const step = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - from) / 220))
    const eased = 1 - (1 - t) ** 3
    zoomAt(factor ** (eased - before), x, y)
    before = eased
    if (t < 1) zooming = requestAnimationFrame(step)
  }
  zooming = requestAnimationFrame(step)
}

const onDown = (e: PointerEvent, n?: SimNode) => {
  if (e.button !== 0) return
  engaged = true
  cancelAnimationFrame(zooming)
  pointers.set(e.pointerId, local(e))
  if (pointers.size === 1) {
    held = n ?? null
    moved = false
    start = local(e)
  } else release()
}
const onMove = (e: PointerEvent) => {
  const last = pointers.get(e.pointerId)
  if (!last || !drawn.value) return
  const p = local(e)
  if (pointers.size === 2) {
    const other = [...pointers].find(([id]) => id !== e.pointerId)![1]
    const before = Math.hypot(last.x - other.x, last.y - other.y) || 1
    zoomAt(Math.hypot(p.x - other.x, p.y - other.y) / before, (p.x + other.x) / 2, (p.y + other.y) / 2)
    moved = true
  } else {
    // a few pixels of slack, so a click with a shaky hand is still a click
    if (!moved && Math.hypot(p.x - start.x, p.y - start.y) < 5) return
    if (!moved) {
      moved = true
      host.value!.setPointerCapture(e.pointerId)
      if (held) {
        cancelAnimationFrame(frame) // grabbed while still opening: carry on from here
        opening.value = false
      }
      if (held && !calm) drawn.value.sim.alphaTarget(0.3).restart()
    }
    const v = view.value
    if (held) {
      held.fx = (p.x - v.x) / v.k
      held.fy = (p.y - v.y) / v.k
      if (calm) {
        held.x = held.fx
        held.y = held.fy
        triggerRef(drawn)
      }
    } else view.value = { ...v, x: v.x + p.x - last.x, y: v.y + p.y - last.y }
  }
  pointers.set(e.pointerId, p)
}
const release = () => {
  if (held) {
    held.fx = held.fy = null
    if (moved) active.value = ''
  }
  held = null
  drawn.value?.sim.alphaTarget(0)
}
const onUp = (e: PointerEvent) => {
  pointers.delete(e.pointerId)
  release()
}
const onLeave = () => {
  if (!pointers.size) engaged = false
}
const onWheel = (e: WheelEvent) => {
  if (!engaged && !e.ctrlKey) return
  e.preventDefault()
  const p = local(e)
  zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), p.x, p.y)
}

// a dragged node keeps its links picked out even when the pointer runs ahead of it
const leave = () => {
  if (!held) active.value = ''
}

const open = (e: MouseEvent, slug?: string) => {
  if (moved) return e.preventDefault()
  if (!slug || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  router.push(`/notes/${slug}`)
}

/** where a line stops, so its arrowhead shows at the edge of the dot */
const end = (a: SimNode, b: SimNode) => {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1
  const cut = Math.min(1, (radius(b) + 3) / d)
  return { x: b.x - (b.x - a.x) * cut, y: b.y - (b.y - a.y) * cut }
}
const lines = computed(() =>
  (drawn.value?.links ?? []).map(({ source: a, target: b }) => {
    const e = end(a, b)
    return { a: a.id, b: b.id, x1: a.x, y1: a.y, x2: e.x, y2: e.y, tag: !b.slug }
  }),
)
const font = computed(() => 12 / Math.min(1, view.value.k))
</script>

<template>
  <div class="graph">
    <div
      ref="host"
      class="stage"
      role="group"
      :aria-label="label"
      @pointerdown="onDown($event)"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @pointerleave="onLeave"
      @wheel="onWheel"
      @dragstart.prevent
    >
      <svg v-if="drawn" :class="{ opening }" :width="size.w" :height="size.h">
        <defs>
          <marker id="note-arrow" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 0 6 3 0 6z" />
          </marker>
        </defs>
        <g :transform="`translate(${view.x} ${view.y}) scale(${view.k})`">
          <line
            v-for="l in lines"
            :key="l.a + '>' + l.b"
            :x1="l.x1"
            :y1="l.y1"
            :x2="l.x2"
            :y2="l.y2"
            :class="{ on: active && (l.a === active || l.b === active), off: active && l.a !== active && l.b !== active }"
            :marker-end="l.tag ? undefined : 'url(#note-arrow)'"
          />
          <component
            :is="n.slug ? 'a' : 'g'"
            v-for="n in drawn.nodes"
            :key="n.id"
            :href="n.slug && `/notes/${n.slug}`"
            :aria-label="n.slug && n.label"
            :aria-current="n.depth === 0 ? 'page' : undefined"
            :class="['node', { me: n.depth === 0, tag: !n.slug, off: active && !near.has(n.id) }]"
            :transform="`translate(${n.x} ${n.y})`"
            @pointerdown.stop="onDown($event, n)"
            @pointerenter="active = n.id"
            @pointerleave="leave"
            @focus="active = n.id"
            @blur="active = ''"
            @click="open($event, n.slug)"
          >
            <circle :r="Math.max(13, 13 / view.k)" class="hit" />
            <circle :r="radius(n)" class="dot" />
            <text :class="{ unnamed: !names.has(n.id) }" :y="radius(n) + font + 2" :font-size="font" text-anchor="middle">{{ n.id === active ? n.label : short(n.label) }}</text>
          </component>
        </g>
      </svg>
    </div>
    <div class="controls">
      <button aria-label="Zoom in" @click="zoom(1.3)"><i class="pi pi-plus"></i></button>
      <button aria-label="Zoom out" @click="zoom(1 / 1.3)"><i class="pi pi-minus"></i></button>
      <button aria-label="Reset the graph" @click="build(true)"><i class="pi pi-refresh"></i></button>
    </div>
  </div>
</template>

<style scoped>
.graph {
  position: relative;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
  overflow: hidden;
}

/* one finger up or down still scrolls the page */
.stage {
  position: absolute;
  inset: 0;
  touch-action: pan-y;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
}

.stage:active {
  cursor: grabbing;
}

svg {
  display: block;
}

line {
  stroke: color-mix(in srgb, var(--ink) 22%, transparent);
}

line.on {
  stroke: var(--accent);
}

line.off {
  stroke: color-mix(in srgb, var(--ink) 8%, transparent);
}

marker path {
  fill: color-mix(in srgb, var(--ink) 45%, var(--bg));
}

.node {
  touch-action: none;
}

a.node {
  cursor: pointer;
}

.hit {
  fill: transparent;
}

.dot {
  fill: color-mix(in srgb, var(--ink) 60%, var(--bg));
}

.tag .dot {
  fill: var(--card);
  stroke: var(--muted);
  stroke-width: 1.5;
}

.me .dot,
a.node:hover .dot,
a.node:focus-visible .dot {
  fill: var(--accent);
}

text {
  fill: var(--ink-2);
  /* an outline in the background colour keeps lines from running through the words */
  paint-order: stroke;
  stroke: var(--card);
  stroke-width: 4px;
  stroke-linejoin: round;
  pointer-events: none;
}

.tag text {
  fill: var(--muted);
}

.me text {
  font-weight: 600;
  fill: var(--ink);
}

.off .dot,
.off text {
  opacity: 0.35;
}

.opening text,
text.unnamed {
  opacity: 0;
}

/* changes fade instead of switching; the rest of the site stays still */
@media (prefers-reduced-motion: no-preference) {
  svg {
    animation: appear 0.35s ease-out;
  }

  .dot,
  line {
    transition:
      fill 0.18s,
      stroke 0.18s,
      opacity 0.18s;
  }

  text {
    transition: opacity 0.3s;
  }
}

@keyframes appear {
  from {
    opacity: 0;
  }
}

.controls {
  position: absolute;
  right: 0.5rem;
  bottom: 0.5rem;
  display: flex;
  gap: 0.25rem;
}

.controls button {
  display: inline-grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--bg);
  color: var(--ink-3);
}

.controls button:hover {
  color: var(--accent-text);
}

.controls .pi {
  font-size: 0.7rem;
}

@media (pointer: coarse) {
  .controls button {
    width: 44px;
    height: 44px;
  }
}
</style>
