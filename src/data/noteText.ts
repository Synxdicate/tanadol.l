import type { NoteMeta } from './renderNotes'

/** Meta description of a note. Kept apart from renderNotes.ts, which must not reach the browser. */
export const noteText = (n: NoteMeta) => `Study notes by Tanadol Langputeh: ${n.title} (${n.folder.replace(/\//g, ' / ')}).`
