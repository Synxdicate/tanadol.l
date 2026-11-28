import type { Directive } from 'vue'

// v-reveal: fades an element in the first time it scrolls into view.
// v-reveal.stagger: the element's children rise in one after another instead.
// Falls back to "always visible" when IntersectionObserver is missing
// or the visitor prefers reduced motion.

let observer: IntersectionObserver | null = null

const getObserver = () => {
  if (observer) return observer
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible')
          observer!.unobserve(e.target)
          if (e.target.classList.contains('reveal-group')) settle(e.target as HTMLElement)
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
  )
  return observer
}

const STEP = 70 // ms between children
const MAX_STEPS = 8

// once a group has risen, drop the reveal classes and delays so the children's own
// hover transitions (card lift, border colour) are not slowed down by them
const settle = (el: HTMLElement) => {
  const n = Math.min(el.children.length, MAX_STEPS)
  setTimeout(() => {
    el.classList.remove('reveal-group', 'is-visible')
    for (const c of el.children) (c as HTMLElement).style.transitionDelay = ''
  }, 700 + n * STEP)
}

export const reveal: Directive<HTMLElement, number | undefined> = {
  mounted(el, binding) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || !('IntersectionObserver' in window)) return
    // anything already on screen at load stays visible: the first frame must be complete
    if (el.getBoundingClientRect().top < window.innerHeight) return
    if (binding.modifiers.stagger) {
      el.classList.add('reveal-group')
      ;[...el.children].forEach((c, i) => ((c as HTMLElement).style.transitionDelay = `${Math.min(i, MAX_STEPS) * STEP}ms`))
      getObserver().observe(el)
      return
    }
    el.classList.add('reveal')
    if (binding.value) el.style.transitionDelay = `${binding.value}ms`
    getObserver().observe(el)
  },
  unmounted(el) {
    observer?.unobserve(el)
  },
}
