declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}
declare module 'virtual:notes' {
  const notes: import('./data/renderNotes').NoteEntry[]
  export default notes
}

declare module 'virtual:note-bodies' {
  const loaders: Record<string, () => Promise<{ default: string } | undefined>>
  export default loaders
}

declare module 'virtual:note-topics' {
  const topics: { label: string; count: number; notes: { slug: string; title: string }[] }[]
  export default topics
}

declare module 'virtual:note-text' {
  const text: Record<string, string>
  export default text
}

declare module 'virtual:note-index' {
  const notes: import('./data/renderNotes').NoteMeta[]
  export default notes
}

declare module 'virtual:article-index' {
  const index: import('./data/parseArticle').ArticleMeta[]
  export default index
}
