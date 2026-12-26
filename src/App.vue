<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, nextTick, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import { profile, projects } from './data/profile'
import { articles } from './data/articleIndex'

// The search palette loads after the page has painted, keeping it out of the main bundle.
const loadPalette = () => import('./components/CommandPalette.vue')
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
  { to: '/notes', label: 'Notes' },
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

// theme: 'light' | 'dark', defaults to OS preference (set pre-paint in index.html)
const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches
const isDark = ref(
  document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === 'dark'
    : prefersDark(),
)
const toggleTheme = () => {
  isDark.value = !isDark.value
  const t = isDark.value ? 'dark' : 'light'
  document.documentElement.dataset.theme = t
  try {
    localStorage.setItem('theme', t)
  } catch {
    /* storage blocked — theme still applies for this visit */
  }
}

const toTop = () => window.scrollTo({ top: 0 })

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
onMounted(() => window.addEventListener('site:toggle-theme', toggleTheme))
onUnmounted(() => window.removeEventListener('site:toggle-theme', toggleTheme))
</script>

<template>
  <div class="shell">
    <a href="#main" class="skip-link">Skip to content</a>
    <CommandPalette v-if="extras" />
    <header class="header-glass">
      <nav ref="navEl" class="nav-container" aria-label="Main">
        <!-- wordmark: the site's own name (repo tanadol.l, domain tanadol-l) -->
        <router-link to="/" class="brand" :aria-label="`${profile.name}, home`">
          tanadol<span class="brand-dot">.</span>l
        </router-link>

        <div class="nav-actions">
        <button class="icon-btn search-btn" aria-label="Search and commands (Ctrl+K)" @click="openPalette">
          <i class="pi pi-search" aria-hidden="true"></i><span class="search-label">Search</span><kbd>{{ modKey }}K</kbd>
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

        <div id="nav-menu" :class="['nav-menu', { open: menuOpen }]">
          <router-link
            v-for="n in nav"
            :key="n.to"
            :to="n.to"
            class="nav-link"
          >{{ n.label }}</router-link>
        </div>
        </div>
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
          <p>{{ profile.role }}</p>
          <a :href="`mailto:${profile.email}`" class="footer-mail">{{ profile.email }}</a>
        </div>
        <nav class="footer-cols" aria-label="Site map">
          <div class="footer-col">
            <h2 class="col-title">Pages</h2>
            <ul>
              <li><router-link to="/">Home</router-link></li>
              <li v-for="n in nav" :key="n.to"><router-link :to="n.to">{{ n.label }}</router-link></li>
            </ul>
          </div>
          <div class="footer-col">
            <h2 class="col-title">Projects</h2>
            <ul>
              <li v-for="p in footerProjects" :key="p.name"><router-link :to="p.caseStudy || '/project'">{{ p.name }}</router-link></li>
              <li><router-link to="/project" class="more">All {{ projects.length }} →</router-link></li>
            </ul>
          </div>
          <div class="footer-col">
            <h2 class="col-title">Writing</h2>
            <ul>
              <li v-for="a in articles" :key="a.slug"><router-link :to="`/article/${a.slug}`">{{ a.enTitle }}</router-link></li>
              <li><a href="/rss.xml" class="more">RSS feed</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h2 class="col-title">Elsewhere</h2>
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
          <span>© {{ year }} {{ profile.name }} · Khon Kaen, Thailand</span>
        </div>
        <button class="to-top" aria-label="Back to top" @click="toTop"><i class="pi pi-arrow-up"></i></button>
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
  position: fixed;
  inset: 0 0 auto 0;
  z-index: 100;
  padding: env(safe-area-inset-top, 0px) max(1.5rem, env(safe-area-inset-right, 0px)) 0
    max(1.5rem, env(safe-area-inset-left, 0px));
  background: var(--bg);
  border-bottom: 1px solid var(--line);
}

.nav-container {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  max-width: var(--page);
  height: 60px;
  margin: 0 auto;
}

.brand {
  font-family: var(--font-mono);
  color: var(--ink);
  font-size: 0.95rem;
  font-weight: 600;
  letter-spacing: -0.02em;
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
  font-size: 0.88rem;
  font-weight: 500;
}

.nav-link:hover,
.nav-link.router-link-active {
  color: var(--ink);
}

.nav-link.router-link-active {
  text-decoration: underline;
  text-decoration-color: var(--accent);
  text-decoration-thickness: 2px;
  text-underline-offset: 6px;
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
  border-radius: 8px;
  display: inline-grid;
  place-items: center;
  font-size: 0.95rem;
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
  font-size: 0.8rem;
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

.content-area:focus {
  outline: none;
}

.content-area {
  flex: 1;
  /* pages load lazily: reserve a full screen so the footer doesn't flash up and then jump (CLS) */
  min-height: 100svh;
  width: 100%;
  max-width: calc(var(--page) + 40px);
  margin: 0 auto;
  padding: calc(92px + env(safe-area-inset-top, 0px)) max(1.5rem, env(safe-area-inset-right, 0px)) 0
    max(1.5rem, env(safe-area-inset-left, 0px));
}

.site-footer {
  max-width: calc(var(--page) + 40px);
  width: 100%;
  margin: 0 auto;
  padding: 3rem 1.5rem 2.5rem;
  border-top: 1px solid var(--line);
  font-size: 0.8rem;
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
  font-size: 0.8rem;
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
  font-size: 0.8rem;
  font-weight: 600;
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
  border-top: 1px solid var(--line);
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
  font-size: 0.8rem;
}

.to-top:hover {
  color: var(--accent-text);
  border-color: var(--accent);
}

.footer-meta {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-width: 0;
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


@media (max-width: 800px) {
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
    border-radius: 8px;
    box-shadow: 0 18px 40px -16px var(--shadow);
    opacity: 0;
    visibility: hidden;
  }

  .nav-menu.open {
    opacity: 1;
    visibility: visible;
  }

  .nav-link {
    padding: 0.85rem 1rem;
    font-size: 0.95rem;
  }

  .nav-link.router-link-active {
    background: var(--accent-soft);
    text-decoration: none;
  }
}
</style>
