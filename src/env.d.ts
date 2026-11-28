declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}
declare module 'virtual:article-index' {
  const index: import('./data/parseArticle').ArticleMeta[]
  export default index
}
