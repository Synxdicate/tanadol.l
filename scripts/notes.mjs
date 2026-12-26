// Copies the notes marked `publish: true` from the Obsidian vault into this repo:
//   npm run notes                 (vault at ~/Documents/Note)
//   NOTES_VAULT=/path npm run notes
// Notes land in src/content/notes/<slug>.md. Images are copied only from Attachments/Own/,
// because the rest are screenshots of other people's course slides.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, relative } from 'node:path'
import sharp from 'sharp'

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

const notes = new Map()
const files = readdirSync(vault, { recursive: true }).filter((f) => f.endsWith('.md') && !f.split('/').some((p) => p.startsWith('.')))
for (const file of files) {
  const text = readFileSync(join(vault, file), 'utf8')
  const [, head, body] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? []
  if (!head || !/^publish:\s*true\s*$/m.test(head)) continue
  const title = basename(file, '.md')
  const slug = head.match(/^permalink:\s*(\S+)/m)?.[1] ?? slugify(title)
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`${file}: add "permalink: english-name" to its properties`)
  if (notes.has(slug)) throw new Error(`${file} and ${notes.get(slug).file} both become /notes/${slug}; add a permalink to one`)
  const tags = [...(head.match(/^tags:\s*\n((?:\s+- .*\n?)+)/m)?.[1] ?? '').matchAll(/- (.+)/g)].map((m) => m[1].trim())
  notes.set(slug, { file, title, tags, body })
}
if (!notes.size) throw new Error('no note has publish: true; leaving the site as it is')

rmSync(out, { recursive: true, force: true })
rmSync(imgOut, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
let images = 0
for (const [slug, n] of notes) {
  const folder = relative('.', dirname(n.file))
  writeFileSync(join(out, `${slug}.md`), `---\ntitle: ${n.title}\nfolder: ${folder}\ntags: ${n.tags.join(', ')}\n---\n${n.body.trimEnd()}\n`)
  for (const [, name] of n.body.matchAll(/!\[\[([^\]|]+\.(?:png|jpe?g|webp))/gi)) {
    const src = join(vault, 'Attachments/Own', basename(name))
    if (!existsSync(src)) continue
    mkdirSync(imgOut, { recursive: true })
    await sharp(src).resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 85 }).toFile(join(imgOut, basename(name).replace(/\.\w+$/, '.webp')))
    images++
  }
}
console.log(`notes: ${notes.size} notes, ${images} images`)
