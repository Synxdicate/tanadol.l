<script setup lang="ts">
// The selected book on the reading desk as a 3D book: real cover on the front, cloth
// spine with the title, page edges on the other three sides. Drag to turn it; picking
// another book spins it round and swaps the cover while its back faces you.
// three.js is imported only when the desk scrolls into view, so no other page (and not
// the first paint of this one) pays for it. Until it is ready, and if WebGL is missing,
// the flat cover underneath stays visible. With reduced motion there is no idle sway or
// spin, only the turn you drag yourself.
import { onMounted, onUnmounted, ref, watch } from 'vue'
import type * as THREE from 'three'
type Lite = typeof import('../three-lite')

const props = defineProps<{ cover: string; cloth: string; title: string; author: string }>()
const emit = defineEmits<{ ready: [] }>()

const host = ref<HTMLElement | null>(null)
const live = ref(false) // canvas is drawing; the parent hides the flat cover

// book proportions (three.js units): 2 wide, 3 tall, 0.42 thick
const W = 2
const H = 3
const D = 0.42
const REST_Y = 0.42 // resting turn: the spine shows on the left
const REST_X = 0.06

let three: Lite
let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let book: THREE.Group
// materials that change per book: the front cover image, the cloth boards, the spine label
let coverMat: THREE.MeshStandardMaterial
let clothMat: THREE.MeshStandardMaterial
let spineMat: THREE.MeshStandardMaterial
let mats: THREE.MeshStandardMaterial[] = []
const geos: THREE.BufferGeometry[] = []
let raf = 0
let last = 0
let reduce = false
let visible = false
let io: IntersectionObserver | null = null
let ro: ResizeObserver | null = null

// rotation state: angle, angular velocity, target; spin = remaining extra turn for a swap
let rotY = REST_Y
let rotX = REST_X
let velY = 0
let dragging = false
let lastX = 0
let lastY = 0
let spin = 0
let pending: { cover: string; cloth: string; title: string } | null = null
let swayUntil = 0
let t = 0

// ---------- textures ----------
const paperTexture = (vertical: boolean) => {
  const c = document.createElement('canvas')
  c.width = vertical ? 32 : 256
  c.height = vertical ? 256 : 32
  const x = c.getContext('2d')!
  x.fillStyle = '#efe6d2'
  x.fillRect(0, 0, c.width, c.height)
  // fine page lines along the edge
  x.strokeStyle = 'rgba(120, 100, 70, 0.18)'
  for (let i = 1; i < (vertical ? c.width : c.height); i += 2) {
    x.beginPath()
    if (vertical) {
      x.moveTo(i + 0.5, 0)
      x.lineTo(i + 0.5, c.height)
    } else {
      x.moveTo(0, i + 0.5)
      x.lineTo(c.width, i + 0.5)
    }
    x.stroke()
  }
  const tex = new three.CanvasTexture(c)
  tex.colorSpace = three.SRGBColorSpace
  return tex
}

const spineTexture = (cloth: string, title: string, author: string) => {
  const c = document.createElement('canvas')
  c.width = 84
  c.height = 600
  const x = c.getContext('2d')!
  x.fillStyle = cloth
  x.fillRect(0, 0, c.width, c.height)
  // rounded-spine shading, like the shelf spines
  const g = x.createLinearGradient(0, 0, c.width, 0)
  g.addColorStop(0, 'rgba(0,0,0,0.35)')
  g.addColorStop(0.25, 'rgba(255,255,255,0.12)')
  g.addColorStop(1, 'rgba(0,0,0,0.3)')
  x.fillStyle = g
  x.fillRect(0, 0, c.width, c.height)
  // gilt bands
  x.fillStyle = '#d8b46a'
  for (const y of [40, 46, 554, 560]) x.fillRect(10, y, c.width - 20, 2)
  // title and author, reading top to bottom
  x.save()
  x.translate(c.width / 2, 70)
  x.rotate(Math.PI / 2)
  x.fillStyle = '#f1e3c4'
  x.textBaseline = 'middle'
  let size = 30
  x.font = `600 ${size}px "Noto Serif Thai", Georgia, serif`
  while (x.measureText(title).width > 380 && size > 14) x.font = `600 ${(size -= 1)}px "Noto Serif Thai", Georgia, serif`
  x.fillText(title, 0, 0)
  x.font = '500 16px "IBM Plex Mono", monospace'
  x.globalAlpha = 0.75
  x.fillText(author.split(' ').slice(-1)[0]!.toUpperCase(), 400, 0)
  x.restore()
  const tex = new three.CanvasTexture(c)
  tex.colorSpace = three.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// a plain cloth front with the title, for covers that fail to load (other sites' images)
const clothFront = (cloth: string, title: string) => {
  const c = document.createElement('canvas')
  c.width = 400
  c.height = 600
  const x = c.getContext('2d')!
  x.fillStyle = cloth
  x.fillRect(0, 0, 400, 600)
  x.fillStyle = '#f1e3c4'
  x.textAlign = 'center'
  x.font = '600 34px "Noto Serif Thai", Georgia, serif'
  x.fillText(title, 200, 280, 340)
  const tex = new three.CanvasTexture(c)
  tex.colorSpace = three.SRGBColorSpace
  return tex
}

const setMap = (m: THREE.MeshStandardMaterial, tex: THREE.Texture | null) => {
  m.map?.dispose()
  m.map = tex
  m.needsUpdate = true
}

const loadCover = (b: { cover: string; cloth: string; title: string }) => {
  const front = coverMat
  new three.TextureLoader().setCrossOrigin('anonymous').load(
    b.cover,
    (tex) => {
      tex.colorSpace = three.SRGBColorSpace
      tex.anisotropy = 4
      setMap(front, tex)
      draw()
    },
    undefined,
    () => {
      setMap(front, clothFront(b.cloth, b.title))
      draw()
    },
  )
}

const dressBook = (b: { cover: string; cloth: string; title: string; author?: string }) => {
  setMap(spineMat, spineTexture(b.cloth, b.title, props.author))
  clothMat.color.set(b.cloth) // board edges and the back cover
  loadCover(b)
}

// ---------- scene ----------
const init = async () => {
  three = await import('../three-lite')
  if (!host.value) return
  try {
    renderer = new three.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  } catch {
    return // no WebGL: the flat cover stays
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = three.SRGBColorSpace
  host.value.appendChild(renderer.domElement)

  scene = new three.Scene()
  camera = new three.PerspectiveCamera(26, 1, 0.1, 50)
  camera.position.set(0, 0, 9.2)

  scene.add(new three.AmbientLight(0xffffff, 1.6))
  const key = new three.DirectionalLight(0xfff1dd, 2.2)
  key.position.set(-3, 4, 6)
  scene.add(key)
  const rim = new three.DirectionalLight(0xffd2b0, 0.8)
  rim.position.set(4, -2, -3)
  scene.add(rim)

  // A hardcover: two boards that overhang a slightly smaller page block, joined by a
  // rounded spine. BoxGeometry face order: +x, -x, +y, -y, +z, -z.
  const std = (opts: THREE.MeshStandardMaterialParameters) => new three.MeshStandardMaterial({ roughness: 0.85, ...opts })
  coverMat = std({ roughness: 0.55 })
  clothMat = std({})
  spineMat = std({ roughness: 0.75 })
  const pagesSide = std({ map: paperTexture(true) })
  const pagesEnd = std({ map: paperTexture(false) })
  const paper = std({ color: 0xefe6d2 })
  mats = [coverMat, clothMat, spineMat, pagesSide, pagesEnd, paper]

  const BOARD = 0.055 // board thickness
  const LIP = 0.07 // how far the boards overhang the pages
  const R = D / 2 // spine radius
  book = new three.Group()
  const box = (w: number, h: number, d: number) => {
    const g = new three.BoxGeometry(w, h, d)
    geos.push(g)
    return g
  }
  // boards run from the spine's centre line to the fore-edge
  const boardW = W - R
  const front = new three.Mesh(box(boardW, H, BOARD), [clothMat, clothMat, clothMat, clothMat, coverMat, clothMat])
  front.position.set(-W / 2 + R + boardW / 2, 0, D / 2 - BOARD / 2)
  const back = new three.Mesh(box(boardW, H, BOARD), clothMat)
  back.position.set(front.position.x, 0, -D / 2 + BOARD / 2)
  // page block, inset from the board edges on the three open sides
  const pages = new three.Mesh(box(boardW - LIP, H - LIP * 2, D - BOARD * 2), [pagesSide, paper, pagesEnd, pagesEnd, paper, paper])
  pages.position.set(-W / 2 + R + (boardW - LIP) / 2, 0, 0)
  // rounded spine: the outer half of a cylinder, wrapped in the cloth label
  const spineGeo = new three.CylinderGeometry(R, R, H, 24, 1, true, Math.PI, Math.PI)
  geos.push(spineGeo)
  const spineMesh = new three.Mesh(spineGeo, spineMat)
  spineMesh.position.set(-W / 2 + R, 0, 0)
  book.add(front, back, pages, spineMesh)
  scene.add(book)
  dressBook(props)
  // first appearance: the book turns in from a three-quarter view to its resting angle
  if (!reduce) {
    rotY = REST_Y + 1.1
    rotX = REST_X - 0.15
  }

  resize()
  ro = new ResizeObserver(resize)
  ro.observe(host.value)
  swayUntil = performance.now() + 4000
  live.value = true
  emit('ready')
  kick()
}

const resize = () => {
  if (!renderer || !host.value) return
  const { width, height } = host.value.getBoundingClientRect()
  if (!width || !height) return
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  draw()
}

const draw = () => {
  if (!renderer || !book) return
  book.rotation.set(rotX, rotY, 0)
  renderer.render(scene, camera)
}

// ---------- motion ----------
const loop = (now: number) => {
  raf = 0
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60)
  last = now
  t += dt
  let moving = false

  if (spin > 0) {
    // the swap spin: ease through one full turn; the cover changes while the back faces us
    const step = Math.max(0.6, spin * 6) * dt
    const before = spin
    spin = Math.max(0, spin - step)
    rotY += before - spin
    const turned = Math.PI * 2 - spin
    if (pending && turned >= Math.PI) {
      dressBook(pending)
      pending = null
    }
    if (spin === 0) {
      rotY = REST_Y + ((rotY - REST_Y) % (Math.PI * 2))
      swayUntil = now + 3000
    }
    moving = true
  } else if (!dragging) {
    // spring back to the resting angle, with a gentle sway for a few seconds after a change
    const sway = !reduce && now < swayUntil ? Math.sin(t * 1.6) * 0.12 * Math.min(1, (swayUntil - now) / 1500) : 0
    const target = REST_Y + sway
    velY += (target - rotY) * 40 * dt
    velY *= Math.exp(-7 * dt)
    rotY += velY * dt
    rotX += (REST_X - rotX) * (1 - Math.exp(-6 * dt))
    moving = Math.abs(target - rotY) > 0.002 || Math.abs(velY) > 0.002 || now < swayUntil
  } else moving = true

  draw()
  if (moving) kick()
  else last = 0
}
const kick = () => {
  if (!raf && renderer && visible && !document.hidden) raf = requestAnimationFrame(loop)
}

// drag to turn (horizontal on touch, so vertical swipes still scroll the page)
const onDown = (e: PointerEvent) => {
  if (!renderer || spin > 0) return
  dragging = true
  lastX = e.clientX
  lastY = e.clientY
  velY = 0
  ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  kick()
}
const onMove = (e: PointerEvent) => {
  if (!dragging) return
  const dx = e.clientX - lastX
  const dy = e.clientY - lastY
  lastX = e.clientX
  lastY = e.clientY
  rotY += dx * 0.012
  rotX = Math.max(-0.5, Math.min(0.5, rotX + dy * 0.006))
  velY = dx * 0.6
  draw()
}
const onUp = () => {
  if (!dragging) return
  dragging = false
  // let go facing away: finish the turn to the nearest resting position instead of unwinding
  const turns = Math.round((rotY - REST_Y) / (Math.PI * 2))
  rotY -= turns * Math.PI * 2
  kick()
}

watch(
  () => props.cover,
  () => {
    if (!renderer) return
    if (reduce) {
      dressBook(props)
      draw()
      return
    }
    pending = { cover: props.cover, cloth: props.cloth, title: props.title }
    spin = Math.PI * 2
    kick()
  },
)

const onVisibility = () => {
  last = 0
  kick()
}

onMounted(() => {
  reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  io = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    if (visible && !renderer) init()
    else kick()
  })
  if (host.value) io.observe(host.value)
  document.addEventListener('visibilitychange', onVisibility)
})

onUnmounted(() => {
  cancelAnimationFrame(raf)
  io?.disconnect()
  ro?.disconnect()
  document.removeEventListener('visibilitychange', onVisibility)
  for (const g of geos) g.dispose()
  for (const m of mats) {
    m.map?.dispose()
    m.dispose()
  }
  renderer?.dispose()
  renderer?.forceContextLoss()
})
</script>

<template>
  <div ref="host" :class="['book3d', { live }]" aria-hidden="true">
    <!-- only the book's own footprint takes the drag; the overflow around it stays click-through -->
    <div
      class="grab"
      title="Drag to turn the book"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
    ></div>
  </div>
</template>

<style scoped>
/* larger than the cover box so the corners never clip while the book turns */
.book3d {
  position: absolute;
  inset: -22% -40%;
  z-index: 3;
  opacity: 0;
  transition: opacity 0.4s ease;
  pointer-events: none;
}

.book3d.live {
  opacity: 1;
}

/* the cover box inside the oversized canvas area (22% / 40% insets of the cover) */
.grab {
  position: absolute;
  z-index: 1;
  top: 15.3%;
  bottom: 15.3%;
  left: 22.2%;
  right: 22.2%;
  touch-action: pan-y;
  cursor: grab;
}

.book3d.live .grab {
  pointer-events: auto;
}

.grab:active {
  cursor: grabbing;
}

.book3d :deep(canvas) {
  position: absolute;
  inset: 0;
  display: block;
  width: 100% !important;
  height: 100% !important;
  filter: drop-shadow(0 18px 18px rgba(0, 0, 0, 0.35));
}
</style>
