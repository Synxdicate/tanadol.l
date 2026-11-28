<script setup lang="ts">
// Fixed background, in two canvas layers:
//  • grid: a faint dot grid with scroll parallax, "+" registration marks every sixth row
//    and column (like a cutting mat), and a pointer "lens" that lifts and tints nearby
//    dots. Redrawn only when the scroll position or the lens actually moves.
//  • packets: now and then a packet runs along the grid lines, turning at nodes like a
//    route through a network, eases to a stop and pings that node. Packets keep to the
//    margins either side of the content column, so they never run behind text; screens
//    without room get none. They only run while the visitor is scrolling or moving the
//    pointer; someone sitting still and reading gets a still page.
// All motion is time-based (same speed at 60 or 144 Hz, no jumps after a dropped frame).
// Static (drawn once, no loop) for reduced motion; pauses while the tab is hidden.
import { onMounted, onUnmounted, ref } from 'vue'

const root = ref<HTMLElement | null>(null)
const grain = ref('')

// 128×128 tile of black specks with random alpha; dark themes invert it (see --grain-*)
const makeGrain = () => {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d')
  if (!x) return ''
  const img = x.createImageData(128, 128)
  // mostly faint specks with the odd darker one, like film grain rather than TV static
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = Math.random() ** 3 * 150
  x.putImageData(img, 0, 0)
  return c.toDataURL('image/png')
}
const gridCanvas = ref<HTMLCanvasElement | null>(null)
const packetCanvas = ref<HTMLCanvasElement | null>(null)
let g: CanvasRenderingContext2D | null = null
let pc: CanvasRenderingContext2D | null = null
let raf = 0
let last = 0
let w = 0
let h = 0
let dpr = 1
let mx = -9999
let my = -9999
let lensX = -9999
let lensY = -9999
let scroll = 0
let smoothScroll = 0
let reduce = false
let colors = { dot: '', accent: '', rgb: '235, 94, 40' }
let gridDirty = true
let drawn = { s: NaN, lx: NaN, ly: NaN }

const GAP = 26
const PARALLAX = 0.35 // the grid moves at 35% of scroll speed
const RADIUS = 150
const MAJOR = 6 // a registration mark every sixth row and column

// packets live in grid space: x from the left edge, y from the top of the page at
// PARALLAX scale, so they stay on their line while the grid scrolls
interface Packet {
  pts: { x: number; y: number }[] // corners so far; the last point is the head
  dx: number
  dy: number
  run: number // distance since the last node
  hops: number // nodes left before it stops
  age: number // seconds
  tail: number // current trail length in px (shrinks to 0 after it stops)
  stopped: boolean
}
interface Ping {
  x: number
  y: number
  t: number // 0 → 1
}
const SPEED = 150 // px per second
const TRAIL = 120 // px
let packets: Packet[] = []
let pings: Ping[] = []
let spawnTimer = 0
let lastActive = 0 // last scroll / pointer activity (ms)
const ACTIVE_FOR = 6000

const easeOut = (t: number) => 1 - (1 - t) ** 3

const readColors = () => {
  const cs = getComputedStyle(document.documentElement)
  const accent = cs.getPropertyValue('--accent').trim()
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(accent)
  colors = {
    dot: cs.getPropertyValue('--ink').trim(),
    accent,
    rgb: m ? `${parseInt(m[1]!, 16)}, ${parseInt(m[2]!, 16)}, ${parseInt(m[3]!, 16)}` : colors.rgb,
  }
  gridDirty = true
}

const resize = () => {
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  w = window.innerWidth
  h = window.innerHeight
  for (const [c, x] of [
    [gridCanvas.value, g],
    [packetCanvas.value, pc],
  ] as const) {
    if (!c || !x) continue
    c.width = w * dpr
    c.height = h * dpr
    x.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  measureLanes()
  gridDirty = true
  drawGrid()
  drawPackets()
}

const drawGrid = () => {
  if (!g) return
  const s = smoothScroll * PARALLAX
  if (!gridDirty && Math.abs(s - drawn.s) < 0.02 && Math.abs(lensX - drawn.lx) < 0.05 && Math.abs(lensY - drawn.ly) < 0.05)
    return
  gridDirty = false
  drawn = { s, lx: lensX, ly: lensY }
  g.clearRect(0, 0, w, h)
  const offset = -s % GAP
  const r2 = RADIUS * RADIUS
  const firstRow = Math.floor(s / GAP) - 1 // grid row index of the first drawn row

  g.fillStyle = colors.dot
  for (let y = offset - GAP, row = firstRow; y < h + GAP; y += GAP, row++) {
    const majorRow = ((row % MAJOR) + MAJOR) % MAJOR === 0
    for (let x = GAP / 2, col = 0; x < w; x += GAP, col++) {
      const dx = x - lensX
      const dy = y - lensY
      if (dx * dx + dy * dy < r2) continue // drawn in the lens pass
      if (majorRow && col % MAJOR === 0) {
        g.globalAlpha = 0.12
        g.fillRect(x - 3.5, y - 0.5, 7, 1)
        g.fillRect(x - 0.5, y - 3.5, 1, 7)
      } else {
        g.globalAlpha = 0.085
        g.fillRect(x - 0.75, y - 0.75, 1.5, 1.5)
      }
    }
  }

  // lens: dots near the pointer grow, push outward and take the accent colour
  if (lensX > -999) {
    g.fillStyle = colors.accent
    const yStart = offset + Math.floor((lensY - RADIUS - offset) / GAP) * GAP
    for (let y = yStart; y < lensY + RADIUS + GAP; y += GAP) {
      const xStart = GAP / 2 + Math.floor((lensX - RADIUS - GAP / 2) / GAP) * GAP
      for (let x = xStart; x < lensX + RADIUS + GAP; x += GAP) {
        const dx = x - lensX
        const dy = y - lensY
        const d2 = dx * dx + dy * dy
        if (d2 >= r2) continue
        const t = 1 - Math.sqrt(d2) / RADIUS // 0 at the edge, 1 at the centre
        const push = t * t * 9
        const len = Math.sqrt(d2) || 1
        g.globalAlpha = 0.12 + t * 0.55
        g.beginPath()
        g.arc(x + (dx / len) * push, y + (dy / len) * push, (1.5 + t * 2.2) / 2, 0, Math.PI * 2)
        g.fill()
      }
    }
  }
  g.globalAlpha = 1
}

const drawPackets = () => {
  if (!pc) return
  pc.clearRect(0, 0, w, h)
  if (!packets.length && !pings.length) return
  const s = smoothScroll * PARALLAX
  const fade = (d: number, tail: number) => `rgba(${colors.rgb}, ${(0.55 * (1 - d / tail) ** 1.6).toFixed(3)})`
  pc.lineWidth = 1.4
  pc.lineCap = 'round'
  for (const p of packets) {
    const head = p.pts[p.pts.length - 1]!
    // trail: walk back from the head along the corners, one gradient per straight piece
    if (p.tail > 0.5) {
      let d = 0
      for (let i = p.pts.length - 1; i > 0 && d < p.tail; i--) {
        const a = p.pts[i]!
        const b = p.pts[i - 1]!
        const seg = Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
        if (seg < 0.01) continue
        const take = Math.min(seg, p.tail - d)
        const ex = a.x + ((b.x - a.x) / seg) * take
        const ey = a.y + ((b.y - a.y) / seg) * take
        const grad = pc.createLinearGradient(a.x, a.y - s, ex, ey - s)
        grad.addColorStop(0, fade(d, p.tail))
        grad.addColorStop(0.5, fade(d + take / 2, p.tail))
        grad.addColorStop(1, fade(d + take, p.tail))
        pc.strokeStyle = grad
        pc.beginPath()
        pc.moveTo(a.x, a.y - s)
        pc.lineTo(ex, ey - s)
        pc.stroke()
        d += take
      }
    }
    // head: fades in at birth, out as the trail drains
    const life = Math.min(1, p.age / 0.35) * (p.stopped ? p.tail / TRAIL : 1)
    pc.fillStyle = colors.accent
    pc.globalAlpha = 0.14 * life
    pc.beginPath()
    pc.arc(head.x, head.y - s, 6, 0, Math.PI * 2)
    pc.fill()
    pc.globalAlpha = 0.85 * life
    pc.beginPath()
    pc.arc(head.x, head.y - s, 1.9, 0, Math.PI * 2)
    pc.fill()
    pc.globalAlpha = 1
  }
  // pings: a ring opening out from the node where a packet stopped
  pc.strokeStyle = colors.accent
  for (const p of pings) {
    pc.globalAlpha = (1 - p.t) ** 2 * 0.5
    pc.beginPath()
    pc.arc(p.x, p.y - s, 3 + easeOut(p.t) * 18, 0, Math.PI * 2)
    pc.stroke()
  }
  pc.globalAlpha = 1
}

// the two margins (px from the left) packets may use: outside the content column
let lanes: [number, number][] = []
function measureLanes() {
  const col = document.querySelector('.nav-container')?.getBoundingClientRect()
  if (!col) return void (lanes = [])
  const pad = GAP * 1.5
  lanes = (
    [
      [GAP, col.left - pad],
      [col.right + pad, w - GAP],
    ] as [number, number][]
  ).filter(([a, b]) => b - a >= GAP * 3)
}
const laneOf = (x: number) => lanes.find(([a, b]) => x >= a - 0.5 && x <= b + 0.5)

const stepPackets = (dt: number) => {
  for (const p of packets) {
    p.age += dt
    if (p.stopped) {
      p.tail = Math.max(0, p.tail - SPEED * 1.4 * dt) // the trail drains into the node
      continue
    }
    p.tail = Math.min(TRAIL, p.tail + SPEED * dt)
    const head = p.pts[p.pts.length - 1]!
    // ease in over the first 0.4 s and slow down over the last hop and a half
    const left = (p.hops - 1) * GAP + (GAP - p.run)
    let move = SPEED * dt * Math.min(1, 0.3 + p.age / 0.4) * Math.max(0.22, Math.min(1, left / (GAP * 1.5)))
    while (move > 0 && !p.stopped) {
      const toNode = GAP - p.run
      if (move < toNode) {
        head.x += p.dx * move
        head.y += p.dy * move
        p.run += move
        break
      }
      // reach the node exactly, then decide what happens there
      head.x += p.dx * toNode
      head.y += p.dy * toNode
      move -= toNode
      p.run = 0
      p.hops--
      if (p.hops <= 0) {
        p.stopped = true
        pings.push({ x: head.x, y: head.y, t: 0 })
        break
      }
      const lane = laneOf(head.x)
      const fits = (dx: number) => !!lane && head.x + dx * GAP >= lane[0] - 0.5 && head.x + dx * GAP <= lane[1] + 0.5
      let ndx = p.dx
      let ndy = p.dy
      if (p.dx !== 0 && !fits(p.dx)) {
        ndx = 0 // about to leave the margin: back onto a vertical line
        ndy = Math.random() < 0.5 ? 1 : -1
      } else if (Math.random() < 0.28) {
        const turn = Math.random() < 0.5 ? 1 : -1
        if (p.dy === 0 || fits(-p.dy * turn)) [ndx, ndy] = [-p.dy * turn, p.dx * turn]
      }
      if (ndx !== p.dx || ndy !== p.dy) {
        p.pts.push({ x: head.x, y: head.y }) // the corner stays; a new head moves on
        p.dx = ndx
        p.dy = ndy
      }
    }
    // forget corners the trail no longer reaches
    let d = 0
    for (let i = p.pts.length - 1; i > 0; i--) {
      d += Math.abs(p.pts[i]!.x - p.pts[i - 1]!.x) + Math.abs(p.pts[i]!.y - p.pts[i - 1]!.y)
      if (d > TRAIL && i > 1) {
        p.pts.splice(0, i - 1)
        break
      }
    }
  }
  packets = packets.filter((p) => !p.stopped || p.tail > 0)
  for (const p of pings) p.t += dt / 0.9
  pings = pings.filter((p) => p.t < 1)
}

const spawn = () => {
  spawnTimer = window.setTimeout(spawn, 2400 + Math.random() * 2800)
  if (document.hidden || packets.length >= 2 || !w || performance.now() - lastActive > ACTIVE_FOR) return
  measureLanes()
  const lane = lanes[Math.floor(Math.random() * lanes.length)]
  if (!lane) return
  // start on a grid node inside the lane, running up or down the margin
  const x = GAP / 2 + Math.ceil((lane[0] + Math.random() * (lane[1] - lane[0]) - GAP / 2) / GAP) * GAP
  if (!laneOf(x)) return
  const y = Math.round((scroll * PARALLAX + h * (0.2 + Math.random() * 0.6)) / GAP) * GAP
  packets.push({
    pts: [
      { x, y },
      { x, y },
    ],
    dx: 0,
    dy: Math.random() < 0.5 ? 1 : -1,
    run: 0,
    hops: 8 + Math.floor(Math.random() * 10),
    age: 0,
    tail: 0,
    stopped: false,
  })
  kick()
}

// The loop runs only while something moves (scroll easing, the lens, packets or pings);
// once everything settles it stops, and any scroll / pointer / packet restarts it.
let lastProgress = ''
const loop = (now: number) => {
  raf = 0
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60) // no leap after a stall
  last = now
  const k = (rate: number) => 1 - Math.exp(-rate * dt) // frame-rate independent easing
  smoothScroll += (scroll - smoothScroll) * k(9)
  if (mx < -999) lensX = lensY = -9999
  else if (lensX < -999) {
    lensX = mx
    lensY = my
  } else {
    lensX += (mx - lensX) * k(14)
    lensY += (my - lensY) * k(14)
  }
  stepPackets(dt)
  drawGrid()
  drawPackets()
  // the drifting glow follows page progress; the property is set on this layer only, so
  // changing it never restyles the rest of the page
  const max = Math.max(1, document.documentElement.scrollHeight - h)
  const progress = (smoothScroll / max).toFixed(4)
  if (progress !== lastProgress) {
    root.value?.style.setProperty('--scroll-progress', progress)
    lastProgress = progress
  }
  const settled =
    !packets.length &&
    !pings.length &&
    Math.abs(scroll - smoothScroll) < 0.2 &&
    (mx < -999 || (Math.abs(mx - lensX) < 0.2 && Math.abs(my - lensY) < 0.2))
  if (settled) last = 0
  else raf = requestAnimationFrame(loop)
}
const kick = () => {
  if (!raf && !reduce && !document.hidden) raf = requestAnimationFrame(loop)
}

const onScroll = () => {
  scroll = window.scrollY
  lastActive = performance.now()
  kick()
}
const onMove = (e: PointerEvent) => {
  if (e.pointerType !== 'mouse') return
  mx = e.clientX
  my = e.clientY
  lastActive = performance.now()
  kick()
}
const onLeave = () => {
  mx = my = -9999
  kick()
}
const onVisibility = () => {
  cancelAnimationFrame(raf)
  raf = 0
  last = 0
  kick()
}

let themeObserver: MutationObserver | null = null
let schemeQuery: MediaQueryList | null = null
const onTheme = () => {
  readColors()
  drawGrid() // the loop may be idle: repaint once in the new colours
  drawPackets()
}

onMounted(() => {
  if (!gridCanvas.value || !packetCanvas.value) return
  g = gridCanvas.value.getContext('2d')
  pc = packetCanvas.value.getContext('2d')
  reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  grain.value = makeGrain()
  readColors()
  scroll = smoothScroll = window.scrollY
  resize()
  window.addEventListener('resize', resize)
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('pointermove', onMove, { passive: true })
  document.addEventListener('mouseleave', onLeave)
  document.addEventListener('visibilitychange', onVisibility)
  themeObserver = new MutationObserver(onTheme)
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  schemeQuery = window.matchMedia('(prefers-color-scheme: dark)')
  schemeQuery.addEventListener('change', onTheme)
  if (!reduce) {
    kick()
    spawnTimer = window.setTimeout(spawn, 1200)
  }
})

onUnmounted(() => {
  cancelAnimationFrame(raf)
  clearTimeout(spawnTimer)
  window.removeEventListener('resize', resize)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('pointermove', onMove)
  document.removeEventListener('mouseleave', onLeave)
  document.removeEventListener('visibilitychange', onVisibility)
  themeObserver?.disconnect()
  schemeQuery?.removeEventListener('change', onTheme)
})
</script>

<template>
  <div ref="root" class="bg-fx no-print" aria-hidden="true">
    <!-- two soft lights: warm accent + a cooler counter-tone, drifting slowly and with scroll -->
    <div class="glow warm"></div>
    <div class="glow cool"></div>
    <canvas ref="gridCanvas" class="grid"></canvas>
    <canvas ref="packetCanvas" class="packets"></canvas>
    <!-- fine film grain so flat colour areas don't look digital: one small noise tile,
         repeated. (A full-screen SVG turbulence filter with a blend mode looked the same but
         made the browser re-composite the whole screen on every frame of scrolling.) -->
    <div class="grain" :style="grain ? { backgroundImage: `url(${grain})` } : undefined"></div>
  </div>
</template>

<style scoped>
.bg-fx {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  overflow: hidden;
  /* soft vignette toward the edges */
  background: radial-gradient(120% 90% at 50% 30%, transparent 55%, color-mix(in srgb, var(--ink) 4%, transparent));
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.grid {
  /* fade the grid out toward the edges so it never competes with content */
  mask-image: radial-gradient(ellipse 85% 75% at 50% 45%, #000 35%, transparent 100%);
  -webkit-mask-image: radial-gradient(ellipse 85% 75% at 50% 45%, #000 35%, transparent 100%);
}

.glow {
  position: absolute;
  border-radius: 50%;
  /* moved with translate (composited, no repaint) as the page scrolls; the gradient is
     already soft, so no blur filter is needed */
  will-change: transform, translate;
}

/* warm light: travels top-right → bottom-left as you scroll, and breathes slowly */
.glow.warm {
  width: 62vmax;
  height: 62vmax;
  left: 72%;
  top: -18%;
  translate: calc(-50% - var(--scroll-progress, 0) * 55vw) calc(-50% + var(--scroll-progress, 0) * 70vh);
  background: radial-gradient(circle, color-mix(in srgb, var(--accent) var(--glow-warm), transparent) 0%, transparent 62%);
  animation: drift-a 26s ease-in-out infinite alternate;
}

/* cooler counter-tone on the opposite side, moving the other way */
.glow.cool {
  width: 52vmax;
  height: 52vmax;
  left: 12%;
  top: 85%;
  translate: calc(-50% + var(--scroll-progress, 0) * 40vw) calc(-50% - var(--scroll-progress, 0) * 55vh);
  background: radial-gradient(circle, color-mix(in srgb, #6f8fa3 var(--glow-cool), transparent) 0%, transparent 62%);
  animation: drift-b 32s ease-in-out infinite alternate;
}

@keyframes drift-a {
  to {
    transform: translate(-6vmax, 5vmax) scale(1.12);
  }
}

@keyframes drift-b {
  to {
    transform: translate(7vmax, -4vmax) scale(0.9);
  }
}

.grain {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background-size: 128px 128px;
  /* per-theme values live in style.css (--grain-*) */
  opacity: var(--grain-opacity);
  filter: var(--grain-filter);
}

@media (prefers-reduced-motion: reduce) {
  .glow {
    animation: none;
  }
}
</style>
