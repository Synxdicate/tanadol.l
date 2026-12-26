// Title + description of each page. Used by the router (browser tab, meta description)
// and by the build, which writes a copy of index.html per page with these in the
// <head> so link previews (LINE, Facebook, X, search results) are right without JS.
export type PageMeta = {
  title: string
  description: string
}

export const SITE = 'https://tanadol-l.vercel.app'
export const SITE_TITLE = 'Tanadol Langputeh — Cybersecurity & Software'

export const PAGES: Record<string, PageMeta> = {
  '/': {
    title: SITE_TITLE,
    description:
      'Tanadol Langputeh (synxdicate): cybersecurity student at Khon Kaen University. Security testing, full-stack builds and CTF; open to IT risk, software engineering and QA internships.',
  },
  '/about': {
    title: 'About',
    description: 'Skills, competition results, education, certifications and practice profiles of Tanadol Langputeh.',
  },
  '/project': {
    title: 'Projects',
    description: 'An internal PKI platform, a C2 framework, IoT builds and web apps, with architecture diagrams and source code.',
  },
  '/project/kao': {
    title: 'Kao case study',
    description: 'How Kao, a running and strength coach app, is tested: 40+ Vitest unit-test files, Playwright end-to-end and accessibility suites, and GitHub Actions CI.',
  },
  '/article': {
    title: 'Articles',
    description: 'Essays in Thai on philosophy, mathematical logic and political theory.',
  },
  '/notes': {
    title: 'Notes',
    description: 'Study notes from my Obsidian vault: networking, security, IT risk, programming, mathematics, philosophy, books and English.',
  },
  '/books': {
    title: 'Bookshelf',
    description: 'What Tanadol is reading: literature, philosophy, economics and books on learning, shelved by category.',
  },
  '/resume': {
    title: 'Resume',
    description: 'CV of Tanadol Langputeh: education, technical skills, competitions, projects and certifications.',
  },
}

/** The browser-tab title for a page title ("About" → "About · Tanadol L."). */
export const tabTitle = (title: string) => (title === SITE_TITLE ? title : `${title} · Tanadol L.`)
