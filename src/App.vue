<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, nextTick, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import { profile, projects } from './data/profile'
import { articles } from './data/articleIndex'
import CursorFx from './components/CursorFx.vue'
import BackgroundFx from './components/BackgroundFx.vue'

// Extras that nobody needs in the first second (record player + piano engine, pixel cat,
// search palette) load after the page has painted, keeping them out of the main bundle.
const loadPalette = () => import('./components/CommandPalette.vue')
const MusicPlayer = defineAsyncComponent(() => import('./components/MusicPlayer.vue'))
const PixelCat = defineAsyncComponent(() => import('./components/PixelCat.vue'))
const CommandPalette = defineAsyncComponent(loadPalette)
const extras = ref(false)
const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)))
const mountExtras = async () => {
  if (extras.value) return
  await loadPalette()
  extras.value = true
  await nextTick()
  await frame() // let the async components finish mounting (and add their listeners)
}

const nav = [
  { to: '/about', label: 'About' },
  { to: '/project', label: 'Projects' },
  { to: '/article', label: 'Articles' },
  { to: '/books', label: 'Books' },
  { to: '/resume', label: 'Resume' },
]

const menuOpen = ref(false)
const route = useRoute()
watch(() => route.fullPath, () => (menuOpen.value = false))
// the phone menu also closes on Escape or a tap anywhere outside the bar
const navEl = ref<HTMLElement | null>(null)
const onDocKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && menuOpen.value) menuOpen.value = false
}
const onDocDown = (e: PointerEvent) => {
  if (menuOpen.value && !navEl.value?.contains(e.target as Node)) menuOpen.value = false
}
onMounted(() => {
  document.addEventListener('keydown', onDocKey)
  document.addEventListener('pointerdown', onDocDown)
})
onUnmounted(() => {
  document.removeEventListener('keydown', onDocKey)
  document.removeEventListener('pointerdown', onDocDown)
})
const year = new Date().getFullYear()

// footer site map
const footerProjects = projects.filter((p) => p.featured)
const elsewhere = [
  { label: 'GitHub', href: profile.links.github },
  { label: 'LinkedIn', href: profile.links.linkedin },
  { label: 'Hack The Box', href: profile.links.htb },
  { label: 'TryHackMe', href: profile.links.thm },
]

// header shadow once the page scrolls
const scrolled = ref(false)
// phones: the record player and the cat sit over the text, so they step aside while
// the reader scrolls down and come back on any scroll up (or near the top)
const tucked = ref(false)
let lastY = 0
const onScroll = () => {
  const y = window.scrollY
  scrolled.value = y > 8
  if (Math.abs(y - lastY) < 6) return
  tucked.value = window.innerWidth <= 720 && y > lastY && y > 160
  lastY = y
}
onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})
onUnmounted(() => window.removeEventListener('scroll', onScroll))

// theme: 'light' | 'dark', defaults to OS preference (set pre-paint in index.html)
const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches
const isDark = ref(
  document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === 'dark'
    : prefersDark(),
)
const applyTheme = () => {
  isDark.value = !isDark.value
  const t = isDark.value ? 'dark' : 'light'
  document.documentElement.dataset.theme = t
  try {
    localStorage.setItem('theme', t)
  } catch {
    /* storage blocked — theme still applies for this visit */
  }
}

// circular reveal from the toggle button where View Transitions are supported
const toggleTheme = (e: MouseEvent) => {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!doc.startViewTransition || reduce) return applyTheme()
  const x = e.clientX || window.innerWidth - 40
  const y = e.clientY || 30
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  doc.startViewTransition(applyTheme).ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' },
    )
  })
}

const toTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })

// command palette (⌘K) and the events it sends
const modKey = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl '
const openPalette = async () => {
  await mountExtras()
  window.dispatchEvent(new CustomEvent('site:open-palette'))
}
// shortcuts pressed before the palette has loaded: load it, then open
const earlyKeys = (e: KeyboardEvent) => {
  if (extras.value) return
  const typing = (e.target as HTMLElement)?.closest('input, textarea, [contenteditable="true"]')
  if (((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
    e.preventDefault()
    openPalette()
  }
}
onMounted(() => {
  window.addEventListener('keydown', earlyKeys)
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  const start = () => mountExtras()
  if (document.readyState === 'complete') (idle ? idle(start, { timeout: 2500 }) : setTimeout(start, 1200))
  else window.addEventListener('load', () => (idle ? idle(start, { timeout: 2500 }) : setTimeout(start, 1200)), { once: true })
})
onUnmounted(() => window.removeEventListener('keydown', earlyKeys))
const onThemeRequest = () => toggleTheme(new MouseEvent('click'))
onMounted(() => window.addEventListener('site:toggle-theme', onThemeRequest))
onUnmounted(() => window.removeEventListener('site:toggle-theme', onThemeRequest))

// sliding highlight under the nav: sits on the active link, follows the hovered one
const menuEl = ref<HTMLElement | null>(null)
const indicator = ref({ x: 0, w: 0, visible: false })
const moveIndicator = (el: Element | null) => {
  if (!el || !menuEl.value) return (indicator.value = { ...indicator.value, visible: false })
  const a = el as HTMLElement
  indicator.value = { x: a.offsetLeft, w: a.offsetWidth, visible: true }
}
const toActive = () => moveIndicator(menuEl.value?.querySelector('.router-link-active') ?? null)
watch(
  () => route.path,
  () => nextTick(toActive),
)
onMounted(() => {
  nextTick(toActive)
  document.fonts?.ready.then(toActive)
  window.addEventListener('resize', toActive)
})
onUnmounted(() => window.removeEventListener('resize', toActive))
</script>

<template>
  <div :class="['shell', { tucked }]">
    <a href="#main" class="skip-link">Skip to content</a>
    <BackgroundFx />
    <CursorFx />
    <template v-if="extras">
      <MusicPlayer />
      <PixelCat />
      <CommandPalette />
    </template>
    <header :class="['header-glass', { scrolled, hidden: tucked && !menuOpen }]">
      <nav ref="navEl" class="nav-container" aria-label="Main">
        <!-- wordmark: the site's own name (repo tanadol.l, domain tanadol-l) -->
        <router-link to="/" class="brand font-mono" :aria-label="`${profile.name}, home`">
          tanadol<span class="brand-dot">.</span>l
        </router-link>

        <div class="nav-actions">
        <button class="icon-btn search-btn" aria-label="Search and commands (Ctrl+K)" @click="openPalette">
          <i class="pi pi-search" aria-hidden="true"></i><span class="search-label">Search</span><kbd class="font-mono">{{ modKey }}K</kbd>
        </button>
        <button class="icon-btn theme-toggle" :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'" @click="toggleTheme">
          <i :class="['pi', isDark ? 'pi-sun' : 'pi-moon']"></i>
        </button>
        <button
          class="icon-btn menu-toggle"
          :aria-expanded="menuOpen"
          aria-controls="nav-menu"
          aria-label="Toggle menu"
          @click="menuOpen = !menuOpen"
        >
          <i :class="['pi', menuOpen ? 'pi-times' : 'pi-bars']"></i>
        </button>

        <div id="nav-menu" ref="menuEl" :class="['nav-menu', { open: menuOpen }]" @mouseleave="toActive">
          <span
            class="nav-indicator"
            :style="{ transform: `translateX(${indicator.x}px)`, width: `${indicator.w}px`, opacity: indicator.visible ? 1 : 0 }"
            aria-hidden="true"
          ></span>
          <router-link
            v-for="n in nav"
            :key="n.to"
            :to="n.to"
            class="nav-link"
            @mouseenter="(e: MouseEvent) => moveIndicator(e.currentTarget as Element)"
            @focus="(e: FocusEvent) => moveIndicator(e.currentTarget as Element)"
          >{{ n.label }}</router-link>
        </div>
        </div>
        <!-- reading progress along the bottom edge (CSS scroll timeline; hidden where unsupported) -->
        <span class="nav-progress" aria-hidden="true"></span>
      </nav>
    </header>

    <main id="main" class="content-area" tabindex="-1">
      <router-view v-slot="{ Component }">
        <component :is="Component" />
      </router-view>
    </main>

    <footer class="site-footer">
      <div class="footer-top">
        <div class="footer-brand">
          <router-link to="/" class="footer-name">{{ profile.name }}</router-link>
          <p>{{ profile.role }}. Writing about philosophy on the side.</p>
          <a :href="`mailto:${profile.email}`" class="footer-mail font-mono">{{ profile.email }}</a>
        </div>
        <nav class="footer-cols" aria-label="Site map">
          <div class="footer-col">
            <h2 class="col-title font-mono">Pages</h2>
            <ul>
              <li><router-link to="/">Home</router-link></li>
              <li v-for="n in nav" :key="n.to"><router-link :to="n.to">{{ n.label }}</router-link></li>
            </ul>
          </div>
          <div class="footer-col">
            <h2 class="col-title font-mono">Projects</h2>
            <ul>
              <li v-for="p in footerProjects" :key="p.name"><router-link :to="p.caseStudy || '/project'">{{ p.name }}</router-link></li>
              <li><router-link to="/project" class="more">All {{ projects.length }} →</router-link></li>
            </ul>
          </div>
          <div class="footer-col">
            <h2 class="col-title font-mono">Writing</h2>
            <ul>
              <li v-for="a in articles" :key="a.slug"><router-link :to="`/article/${a.slug}`">{{ a.enTitle }}</router-link></li>
              <li><a href="/rss.xml" class="more">RSS feed</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h2 class="col-title font-mono">Elsewhere</h2>
            <ul>
              <li v-for="l in elsewhere" :key="l.label">
                <a :href="l.href" target="_blank" rel="noopener noreferrer">{{ l.label }} <i class="pi pi-arrow-up-right"></i></a>
              </li>
            </ul>
          </div>
        </nav>
      </div>
      <div class="footer-bottom">
        <div class="footer-meta">
          <span class="font-mono">© {{ year }} {{ profile.name }} · Khon Kaen, Thailand</span>
          <span class="credits font-mono">
            Music: MIDI from the
            <a href="https://www.mutopiaproject.org" target="_blank" rel="noopener noreferrer">Mutopia Project</a>
            (public domain / CC BY-SA), piano samples
            <a href="https://github.com/Tonejs/audio" target="_blank" rel="noopener noreferrer">Salamander Grand Piano</a>
            by Alexander Holm (CC BY 3.0)
          </span>
        </div>
        <button class="to-top font-mono" aria-label="Back to top" @click="toTop"><i class="pi pi-arrow-up"></i></button>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.shell {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}

.header-glass {
  view-transition-name: site-header; /* stays put while pages cross-fade */
  position: fixed;
  inset: 0 0 auto 0;
  z-index: 100;
  padding: calc(0.75rem + env(safe-area-inset-top, 0px)) max(1rem, env(safe-area-inset-right, 0px)) 0
    max(1rem, env(safe-area-inset-left, 0px));
  pointer-events: none; /* only the bar itself takes clicks */
  transition: transform 0.45s var(--ease);
}

/* phones: the bar slides away while reading down and returns on any scroll up */
.header-glass.hidden {
  transform: translateY(calc(-100% - 0.5rem));
}

/* the bar: a floating rounded panel. Nearly opaque, so no backdrop blur: it would
   re-blur the animated background under it on every frame for no visible gain. */
.nav-container {
  pointer-events: auto;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  max-width: calc(1000px - 1.5rem);
  margin: 0 auto;
  padding: 0.45rem 0.5rem 0.45rem 0.6rem;
  background: var(--header-bg);
  border: 1px solid var(--line);
  border-radius: 14px;
  box-shadow: 0 1px 0 var(--shadow);
  transition: box-shadow 0.4s var(--ease), border-color 0.3s;
}

.header-glass.scrolled .nav-container {
  border-color: color-mix(in srgb, var(--ink) 12%, transparent);
  box-shadow: 0 1px 0 var(--shadow), 0 12px 32px -12px var(--shadow);
}

.brand {
  padding: 0.35rem 0.55rem;
  border-radius: 8px;
  color: var(--ink);
  font-size: 0.95rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  transition: color 0.15s;
}

.brand-dot {
  color: var(--accent);
  font-weight: 700;
}

.brand:hover {
  color: var(--accent-text);
}

.nav-menu {
  position: relative;
  display: flex;
  gap: 0.15rem;
  align-items: center;
}

.nav-link {
  position: relative;
  z-index: 1;
  padding: 0.5rem 0.8rem;
  border-radius: 8px;
  color: var(--ink-3);
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  transition: color 0.15s;
}

.nav-link:hover,
.nav-link.router-link-active {
  color: var(--ink);
}

/* the active page also gets a small accent dot under its label */
.nav-link.router-link-active::before {
  content: '';
  position: absolute;
  left: 50%;
  bottom: 3px;
  width: 4px;
  height: 4px;
  margin-left: -2px;
  border-radius: 50%;
  background: var(--accent);
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-direction: row-reverse;
}

.icon-btn {
  background: none;
  border: 1px solid transparent;
  color: var(--ink-2);
  cursor: pointer;
  width: 36px;
  height: 36px;
  border-radius: 9px;
  display: inline-grid;
  place-items: center;
  font-size: 0.95rem;
  transition: border-color 0.2s, color 0.2s, background 0.2s;
}

.icon-btn:hover {
  background: var(--accent-soft);
  color: var(--accent-text);
}

.menu-toggle {
  display: none;
}

.search-btn {
  display: inline-flex;
  align-items: center;
  width: auto;
  gap: 0.5rem;
  padding: 0 0.45rem 0 0.7rem;
  border-color: var(--line);
  background: var(--card);
  font-size: 0.8rem;
  color: var(--muted);
}

.search-label {
  font-size: 0.78rem;
  font-weight: 500;
  margin-right: 0.6rem;
}

.search-btn kbd {
  font-size: 0.62rem;
  color: var(--muted);
  padding: 0.15rem 0.35rem;
  border: 1px solid var(--line);
  border-radius: 5px;
  background: var(--bg);
}

.search-btn:hover {
  border-color: var(--accent);
}

.search-btn:hover kbd {
  color: var(--accent-text);
}

/* reading progress: a hairline along the bar's bottom edge, driven by the page scroll */
.nav-progress {
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: -1px;
  height: 2px;
  border-radius: 2px;
  background: var(--accent);
  transform-origin: left;
  transform: scaleX(0);
  opacity: 0;
}

@supports (animation-timeline: scroll()) {
  .nav-progress {
    opacity: 0.85;
    animation: nav-progress linear both;
    animation-timeline: scroll(root);
  }
}

@keyframes nav-progress {
  to {
    transform: scaleX(1);
  }
}

.skip-link {
  position: fixed;
  top: -100px;
  left: 1rem;
  z-index: 200;
  background: var(--ink);
  color: var(--bg);
  padding: 0.6rem 1rem;
  border-radius: 6px;
  font-size: 0.8rem;
  font-weight: 700;
}

.skip-link:focus {
  top: 1rem;
}

/* one shared highlight that glides behind the links: rests on the active page,
   follows the hovered one */
.nav-indicator {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  border-radius: 8px;
  background: var(--accent-soft);
  pointer-events: none;
  transition: transform 0.3s var(--ease), width 0.3s var(--ease), opacity 0.2s;
}

/* View Transitions: the theme toggle animates a circular clip instead of a crossfade */
:global(::view-transition-old(root)),
:global(::view-transition-new(root)) {
  animation: none;
  mix-blend-mode: normal;
}

.content-area:focus {
  outline: none;
}

.content-area {
  flex: 1;
  /* pages load lazily: reserve a full screen so the footer doesn't flash up and then jump (CLS) */
  min-height: 100svh;
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
  padding: calc(100px + env(safe-area-inset-top, 0px)) max(1.5rem, env(safe-area-inset-right, 0px)) 0
    max(1.5rem, env(safe-area-inset-left, 0px));
}

.site-footer {
  max-width: 1000px;
  width: 100%;
  margin: 0 auto;
  padding: 3rem 1.5rem 2.5rem;
  border-top: 1px solid var(--line);
  font-size: 0.75rem;
  color: var(--muted);
}

.footer-top {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 2.4fr);
  gap: 2.5rem;
  padding-bottom: 2.5rem;
}

.footer-name {
  font-weight: 700;
  font-size: 1rem;
  color: var(--ink);
  letter-spacing: -0.01em;
}

.footer-brand p {
  margin: 0.5rem 0 0.9rem;
  font-size: 0.85rem;
  line-height: 1.6;
  color: var(--ink-3);
  max-width: 26ch;
}

.footer-mail {
  font-size: 0.75rem;
  color: var(--ink-3);
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: var(--line);
  overflow-wrap: anywhere;
}

.footer-cols {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1.5rem;
}

.col-title {
  margin: 0 0 0.9rem;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--muted);
}

.footer-col ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.footer-col a {
  font-size: 0.85rem;
  color: var(--ink-2);
  line-height: 1.35;
}

.footer-col .pi {
  font-size: 0.6rem;
  color: var(--muted);
}

.footer-col .more {
  color: var(--muted);
  font-size: 0.8rem;
}

.footer-mail:hover,
.footer-name:hover,
.footer-col a:hover,
.footer-col a:hover .pi {
  color: var(--accent-text);
}

.footer-bottom {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px dashed var(--line);
}

.to-top {
  width: 28px;
  height: 28px;
  margin-left: 0.4rem;
  display: inline-grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid var(--line);
  background: var(--card);
  color: var(--muted);
  font-size: 0.75rem;
  transition: color 0.2s, border-color 0.2s, transform 0.25s var(--ease);
}

.to-top:hover {
  color: var(--accent-text);
  border-color: var(--accent);
  transform: translateY(-2px);
}

.footer-meta {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-width: 0;
}

.credits {
  font-size: 0.75rem;
  color: var(--muted);
  line-height: 1.6;
  max-width: 560px;
}

.credits a {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.credits a:hover {
  color: var(--accent-text);
}

/* keep the footer icons clear of the floating vinyl button and cat house:
   icons go first, on their own row, and the footer gets room at the bottom */
@media (max-width: 1100px) {
  .site-footer {
    padding-bottom: calc(6.5rem + env(safe-area-inset-bottom, 0px));
  }
}

@media (max-width: 800px) {
  .footer-top {
    grid-template-columns: 1fr;
    gap: 2rem;
  }

  .footer-cols {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2rem 1.5rem;
  }
}


@media (max-width: 640px) {
  .header-glass {
    padding-left: max(0.6rem, env(safe-area-inset-left, 0px));
    padding-right: max(0.6rem, env(safe-area-inset-right, 0px));
  }

  .menu-toggle {
    display: inline-grid;
  }

  .search-btn {
    width: 36px;
    padding: 0;
    border-color: transparent;
    background: none;
    justify-content: center;
  }

  .search-label,
  .search-btn kbd {
    display: none;
  }

  .nav-actions {
    gap: 0.15rem;
  }

  .nav-indicator,
  .nav-link.router-link-active::before {
    display: none;
  }

  /* the menu drops out of the bar as its own card */
  .nav-menu {
    position: absolute;
    top: calc(100% + 0.5rem);
    left: 0;
    right: 0;
    flex-direction: column;
    align-items: stretch;
    gap: 0.15rem;
    padding: 0.4rem;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: 14px;
    box-shadow: 0 18px 40px -16px var(--shadow);
    opacity: 0;
    visibility: hidden;
    transform: translateY(-6px) scale(0.98);
    transform-origin: top right; /* grows out of the menu button */
    transition: opacity 0.2s, transform 0.3s var(--ease), visibility 0s linear 0.3s;
  }

  .nav-menu.open {
    opacity: 1;
    visibility: visible;
    transform: none;
    transition: opacity 0.2s, transform 0.3s var(--ease), visibility 0s;
  }

  .nav-link {
    padding: 0.85rem 1rem;
    font-size: 0.95rem;
  }

  .nav-link.router-link-active {
    background: var(--accent-soft);
    color: var(--accent-text);
  }
}
</style>
