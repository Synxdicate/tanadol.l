// Copies the notes marked `publish: true` from the Obsidian vault into this repo:
//   npm run notes                 (vault at ~/Documents/Note)
//   NOTES_VAULT=/path npm run notes
// Notes land in src/content/notes/<slug>.md. Images are copied only from Attachments/Own/,
// because the rest are screenshots of other people's course slides.
// Excalidraw drawings with `publish: true` become SVG pictures, on a page of their own and
// wherever a note embeds them.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, relative } from 'node:path'
import sharp from 'sharp'
import { drawingSvg, isDrawing, readScene } from './excalidraw.mjs'

const vault = process.env.NOTES_VAULT ?? join(homedir(), 'Documents/Note')
const out = new URL('../src/content/notes/', import.meta.url).pathname
const imgOut = new URL('../public/notes/', import.meta.url).pathname
if (!existsSync(vault)) {
  console.error(`notes: no vault at ${vault}. Set NOTES_VAULT to its folder.`)
  process.exit(1)
}

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

// ---------- when a note was last changed ----------
// The file dates are no help (moving or syncing resets them), so this asks the vault's git history
// when the words last changed. In order: a later edit, `updated:` in the properties, the date
// written at the top of the note, the day the file was added.
const git = (...args) => execFileSync('git', ['-C', vault, '-c', 'core.quotepath=false', ...args], { encoding: 'utf8', maxBuffer: 1 << 26 })
// commits that only moved files or changed properties and links
const HOUSEKEEPING = ['ab81fdc', '5b61024', 'a589b76']
const words = (text) =>
  text
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/^(tags|status):.*$/gim, '')
    .replace(/!\[\[[^\]]*\]\]|!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, (_, name) => name.split('/').pop())
    .replace(/\s+/g, '')
const day = (d) => d.toLocaleDateString('sv') // yyyy-mm-dd, local time
const lastChange = (file, text, head, body) => {
  // newest first: hash, date, and the path the file had then
  const log = [...git('log', '--follow', '--format=%x00%h %ad', '--date=short', '--name-only', '--', file).matchAll(/\0(\S+) (\S+)\n+([^\0\n]+)/g)]
  const versions = log.map(([, hash, date, path]) => ({ hash, date, words: words(git('show', `${hash}:${path}`)) }))
  if (!versions.length || versions[0].words !== words(text)) return ['updated', day(statSync(join(vault, file)).mtime)]
  for (let i = 0; i < versions.length - 1; i++) {
    const v = versions[i]
    if (v.words !== versions[i + 1].words && !HOUSEKEEPING.some((h) => v.hash.startsWith(h))) return ['updated', v.date]
  }
  const set = head.match(/^updated:\s*(\d{4}-\d{2}-\d{2})/m)?.[1]
  if (set) return ['updated', set]
  const top = body.match(/^\s*(\d{4}-\d{2}-\d{2})\s/)?.[1]
  return top ? ['written', top] : ['updated', versions.at(-1).date]
}

const notes = new Map()
const files = readdirSync(vault, { recursive: true }).filter((f) => f.endsWith('.md') && !f.split('/').some((p) => p.startsWith('.')))
for (const file of files) {
  const text = readFileSync(join(vault, file), 'utf8')
  const [, head, body] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? []
  if (!head || !/^publish:\s*true\s*$/m.test(head)) continue
  const title = head.match(/^title:\s*(.+)$/m)?.[1].trim() ?? basename(file, '.md')
  const slug = head.match(/^permalink:\s*(\S+)/m)?.[1] ?? slugify(title)
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`${file}: add "permalink: english-name" to its properties`)
  if (notes.has(slug)) throw new Error(`${file} and ${notes.get(slug).file} both become /notes/${slug}; add a permalink to one`)
  const tags = [...(head.match(/^tags:\s*\n((?:\s+- .*\n?)+)/m)?.[1] ?? '').matchAll(/- (.+)/g)].map((m) => m[1].trim())
  const inline = head.match(/^tags:\s*\[(.*)\]/m)?.[1].split(',').map((t) => t.trim()).filter(Boolean) ?? []
  notes.set(slug, { file, title, tags: [...tags, ...inline], body, drawing: isDrawing(text), change: lastChange(file, text, head, body) })
}
if (!notes.size) throw new Error('no note has publish: true; leaving the site as it is')

// a drawing is embedded by its file name, with or without the .excalidraw ending
const drawingName = (s) => basename(s.trim()).replace(/\.md$/, '').replace(/\.excalidraw$/, '').toLowerCase()
const drawings = new Map()
for (const [slug, n] of notes) {
  if (!n.drawing) continue
  const { svg, skipped } = drawingSvg(readScene(n.body), n.title)
  if (skipped.length) console.warn(`${n.file}: left out ${skipped.join(', ')}`)
  drawings.set(drawingName(n.file), { slug, svg })
  n.body = `![[${slug}.svg]]`
}

rmSync(out, { recursive: true, force: true })
rmSync(imgOut, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
for (const { slug, svg } of drawings.values()) writeFileSync(join(out, `${slug}.svg`), svg)
let images = 0
for (const [slug, n] of notes) {
  n.body = n.body.replace(/!\[\[([^\]|#]+)[^\]]*\]\]/g, (embed, name) => {
    const d = drawings.get(drawingName(name))
    return d ? `![[${d.slug}.svg]]` : embed
  })
  const folder = relative('.', dirname(n.file))
  writeFileSync(join(out, `${slug}.md`), `---\ntitle: ${n.title}\nfolder: ${folder}\ntags: ${n.tags.join(', ')}\n${n.change.join(': ')}\n---\n${n.body.trimEnd()}\n`)
  for (const [, name] of n.body.matchAll(/!\[\[([^\]|]+\.(?:png|jpe?g|webp))/gi)) {
    const src = join(vault, 'Attachments/Own', basename(name))
    if (!existsSync(src)) continue
    mkdirSync(imgOut, { recursive: true })
    await sharp(src).resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 85 }).toFile(join(imgOut, basename(name).replace(/\.\w+$/, '.webp')))
    images++
  }
}
console.log(`notes: ${notes.size} notes, ${images} images, ${drawings.size} drawings`)
