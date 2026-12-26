declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}
declare module 'virtual:notes' {
  const notes: import('./data/renderNotes').Note[]
  export default notes
}

declare module 'virtual:note-index' {
  const notes: import('./data/renderNotes').NoteMeta[]
  export default notes
}

declare module 'virtual:article-index' {
  const index: import('./data/parseArticle').ArticleMeta[]
  export default index
}
