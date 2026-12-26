// One repository as GET /api/github/recent returns it: shared by the API (api/index.ts) and
// the "Recently pushed" list.
export interface Repo {
  name: string
  html_url: string
  description: string | null
  language: string | null
  pushed_at: string
  stargazers_count: number
}
