// How far a visitor has read each essay (0–1, 1 = finished), kept in this browser only.
// Storage can be missing (private mode, blocked site data); every call fails quietly.
const KEY = 'read-progress'

const load = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') ?? {}
  } catch {
    return {}
  }
}

export const getProgress = (slug: string) => load()[slug] ?? 0

export const saveProgress = (slug: string, value: number) => {
  const all = load()
  // finishing sticks: scrolling back up to re-read a part doesn't un-finish the essay
  if (all[slug] === 1) return
  all[slug] = value >= 0.97 ? 1 : Math.round(value * 100) / 100
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    /* ignore */
  }
}
