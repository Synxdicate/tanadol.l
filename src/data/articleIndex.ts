// Essay list without the essay text (titles, dates, covers, reading time), built from the
// Markdown front matter by the article-index plugin in vite.config.ts. Small enough for
// every page: the footer, the router, Home, the Articles list and the search palette.
import index from 'virtual:article-index'
import type { ArticleMeta } from './parseArticle'

export type { ArticleMeta } from './parseArticle'

export const articles: ArticleMeta[] = index
export const findArticle = (slug: string) => articles.find((a) => a.slug === slug)
export const readMinutes = (a: ArticleMeta) => a.minutes
