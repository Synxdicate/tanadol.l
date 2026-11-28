// Web sizes of essay covers, written by scripts/covers.mjs (cropped to 16:7).
const WIDTHS = [640, 960, 1280, 1600]
const LOCAL = /^\/articles\/covers\/[^/]+\.\w+$/

export const HERO_SIZES = '(max-width: 900px) 100vw, 840px'
export const THUMB_SIZES = '(max-width: 720px) 92vw, 320px'

const sized = (src: string, w: number) => src.replace(/^(\/articles\/covers\/)(.+)\.\w+$/, `$1sized/$2-${w}.webp`)

/** src + srcset for a cover; images from elsewhere are used as they are */
export const coverSources = (cover?: string) => {
  if (!cover) return null
  if (!LOCAL.test(cover)) return { src: cover, srcset: undefined }
  return { src: sized(cover, 1280), srcset: WIDTHS.map((w) => `${sized(cover, w)} ${w}w`).join(', ') }
}

/** start downloading an essay's cover while its page code is still loading */
export const preloadCover = (cover?: string) => {
  const s = coverSources(cover)
  if (!s || document.querySelector(`link[data-cover="${s.src}"]`)) return
  const link = Object.assign(document.createElement('link'), { rel: 'preload', as: 'image', href: s.src })
  if (s.srcset) {
    link.setAttribute('imagesrcset', s.srcset)
    link.setAttribute('imagesizes', HERO_SIZES)
  }
  link.setAttribute('fetchpriority', 'high')
  link.dataset.cover = s.src
  document.head.appendChild(link)
}
