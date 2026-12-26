// How the notes are grouped and introduced on /notes and in the list beside each note.
import type { NoteEntry } from './renderNotes'

// Folders in reading order. A folder missing here still shows up, after these.
const ORDER = ['Networking/CCNA', 'Networking/CCNP', 'Networking', 'Security', 'IT Risk', 'Programming', 'Mathematics', 'Philosophy', 'Learning', 'Learning/Books', 'English/Grammar']

export interface Topic {
  folder: string
  label: string
  notes: NoteEntry[]
}

export function topics(notes: NoteEntry[]): Topic[] {
  const rank = (f: string) => (ORDER.includes(f) ? ORDER.indexOf(f) : ORDER.length)
  return [...new Set(notes.map((n) => n.folder))]
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map((folder) => ({ folder, label: folder.split('/').pop()!, notes: notes.filter((n) => n.folder === folder) }))
}

/** A note that only lists the others in its folder. */
export const isIndex = (n: Pick<NoteEntry, 'title' | 'folder'>) => n.folder.split('/').pop() === n.title

/** "Day 13 Subnetting (Part I)" → day "13", name "Subnetting (Part I)" */
export const splitDay = (title: string) => {
  const m = title.match(/^Day ([\d&]+) (.+)$/)
  return m ? { day: m[1], name: m[2] } : { day: '', name: title }
}

// "Ethernet LAN Switching (Part 1)" and "Ethernet LAN Switching" count as the same name
const bare = (s: string) =>
  s
    .toLowerCase()
    .replace(/\(?part [\divx]+\)?/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()
const SAYS_NOTHING = /^(commands?|quiz|conclusion|additional practice|qna|examples?|quick note|เพิ่มเติม|สรุป|)$/

/** What a note covers: its own headings, or nothing when they only repeat the title. */
export function covers(n: Pick<NoteEntry, 'title' | 'toc'>) {
  const title = bare(n.title)
  const heads = [...new Set(n.toc.map((t) => t.text))].filter((t) => !SAYS_NOTHING.test(bare(t)) && !title.includes(bare(t)))
  return heads.slice(0, 5).join(', ')
}

/** The words around the first match, cut between words. */
export function around(text: string, query: string) {
  const at = text.toLowerCase().indexOf(query.toLowerCase())
  if (at < 0) return ''
  const end = at + query.length
  // Thai runs on without spaces: with none nearby, start at the match itself
  const space = text.indexOf(' ', at - 25)
  const start = at <= 25 ? 0 : space < 0 || space >= at ? at : space + 1
  const stop = end + 45 >= text.length ? text.length : Math.max(end, text.lastIndexOf(' ', end + 45))
  return (start ? '…' : '') + text.slice(start, stop).trim() + (stop < text.length ? '…' : '')
}
