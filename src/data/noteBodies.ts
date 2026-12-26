// The HTML of a note is a file of its own, fetched when that note is opened or previewed.
import loaders from 'virtual:note-bodies'

const loaded = new Map<string, string>()

export async function loadBody(slug: string) {
  if (loaded.has(slug) || !Object.hasOwn(loaders, slug)) return
  // undefined when the file is gone after a new deploy; the router then reloads the page
  const html = (await loaders[slug]())?.default
  if (html !== undefined) loaded.set(slug, html)
}

/** Ready once loadBody(slug) has finished; the router waits for it before it shows a note. */
export const noteBody = (slug: string) => loaded.get(slug) ?? ''
