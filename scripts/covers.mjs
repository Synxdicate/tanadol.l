// Makes the web sizes of every essay cover in public/articles/covers/.
// You only add the original image (any size, .webp/.jpg/.png); this writes
// covers/sized/<name>-<width>.webp, cropped to the 16:7 frame the site shows
// (so no hidden pixels are downloaded), plus covers/og/<name>.jpg, the 1200×630 picture
// link previews show when an essay is shared. Runs before `npm run dev` and `npm run build`;
// a size is only redone when the original is newer.
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { join, parse } from 'node:path'
import sharp from 'sharp'

const DIR = 'public/articles/covers'
const OUT = join(DIR, 'sized')
const OG = join(DIR, 'og')
export const WIDTHS = [640, 960, 1280, 1600]
const RATIO = 16 / 7

mkdirSync(OUT, { recursive: true })
mkdirSync(OG, { recursive: true })
let made = 0
for (const file of readdirSync(DIR)) {
  const src = join(DIR, file)
  if (!statSync(src).isFile() || !/\.(webp|jpe?g|png|avif)$/i.test(file)) continue
  const { name } = parse(file)
  for (const w of WIDTHS) {
    const dest = join(OUT, `${name}-${w}.webp`)
    if (existsSync(dest) && statSync(dest).mtimeMs >= statSync(src).mtimeMs) continue
    await sharp(src)
      .resize(w, Math.round(w / RATIO), { fit: 'cover', position: 'centre' })
      .webp({ quality: 70, effort: 6 })
      .toFile(dest)
    made++
  }
  // JPEG for link previews: every app that unfurls links reads it
  const og = join(OG, `${name}.jpg`)
  if (!existsSync(og) || statSync(og).mtimeMs < statSync(src).mtimeMs) {
    await sharp(src).resize(1200, 630, { fit: 'cover', position: 'centre' }).jpeg({ quality: 78, mozjpeg: true }).toFile(og)
    made++
  }
}
console.log(made ? `covers: wrote ${made} sized image(s)` : 'covers: up to date')
