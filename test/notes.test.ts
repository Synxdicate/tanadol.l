import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderNotes } from '../src/data/renderNotes.ts'

const note = (slug: string, title: string, body: string, folder = 'Net') => ({ slug, raw: `---\ntitle: ${title}\nfolder: ${folder}\ntags: a, b\n---\n${body}` })
const one = (body: string, images: string[] = []) => renderNotes([note('x', 'X', body)], images)[0]

test('links between published notes work both ways', () => {
  const [a, b] = renderNotes([note('a', 'A', 'see [[B#Part one|this]]'), note('b', 'B', '# Part one')])
  assert.match(a.html, /<a href="\/notes\/b#part-one">this<\/a>/)
  assert.deepEqual(b.backlinks, ['a'])
  assert.deepEqual(a.tags, ['a', 'b'])
})

test('a link to an unpublished note is plain text, never a dead link', () => {
  const { html } = one('see [[Secret]]')
  assert.doesNotMatch(html, /<a /)
  assert.match(html, /see Secret/)
})

test('only copied images are shown, and one left out leaves no trace', () => {
  const { html, text } = one('![[mine.png]]\n\n![[s1.png]]\n![[s2.png|500]]\n\nbefore\n![[s3.png]]\nafter\n\n- ![[s4.png]]\n- item', ['mine.webp'])
  assert.match(html, /<img src="\/notes\/mine\.webp" alt="mine"/)
  assert.equal(html.replace(/<img[^>]*>/, '').replace(/\s+/g, ''), '<p></p><p>before<br>after</p><ul><li>item</li></ul>')
  assert.equal(text, 'before after item')
})

test('math renders, but dollar signs in code stay as they are', () => {
  const { html } = one('$$2^n-2$$ and $x$ and `enable secret 5 $1$mERr$Yl`')
  assert.equal(html.match(/<math/g)?.length, 2)
  assert.match(html, /<code>enable secret 5 \$1\$mERr\$Yl<\/code>/)
})

test('headings start at h2, get unique ids and fill the table of contents', () => {
  const n = one('# VLAN\n## command\n## command')
  assert.deepEqual(n.toc.map((t) => [t.id, t.level]), [['vlan', 2], ['command', 3], ['command-2', 3]])
  assert.match(n.html, /<h2 id="vlan">/)
})

test('raw HTML in a note is escaped', () => {
  assert.doesNotMatch(one('<script>alert(1)</script>').html, /<script/)
})

test('the folder index comes first and days sort by number', () => {
  const order = renderNotes(['Day 10', 'Day 3', 'Net'].map((t) => note(t, t, ''))).map((n) => n.title)
  assert.deepEqual(order, ['Net', 'Day 3', 'Day 10'])
})

test('the template around an older note is left out, its content is not', () => {
  const { html, toc } = renderNotes([note('v', 'Vim', '2024-07-01\nstatus: \nTags: [[X]]\n\n# Vim\ntext <u>here</u>\n\n## QnA\n\n\n---\n**Reference**\n')])[0]
  assert.equal(html.trim(), '<p>text here</p>')
  assert.deepEqual(toc, [])
  assert.match(one('intro\n\n---\n**Reference**\nhttps://a.example').html, /Reference/)
})

test('a note keeps the date its text last changed', () => {
  const [a, b] = renderNotes([{ slug: 'a', raw: '---\ntitle: A\nfolder: N\ntags: \nupdated: 2026-04-17\n---\nx' }, note('b', 'B', 'x')])
  assert.equal(a.updated, '2026-04-17')
  assert.equal(b.updated ?? b.written, undefined)
})

test('a drawing is shown as its picture, and its words can be searched', () => {
  const svg = (w: number) => `<svg class="drawing" width="${w}" height="9"><text>Fetch</text></svg>`
  const [n] = renderNotes([note('d', 'D', '![[d.svg]]')], [], { 'd.svg': svg(300) })
  assert.match(n.html, /<span class="sketch"><svg/)
  assert.doesNotMatch(n.html, /Enlarge/)
  assert.equal(n.text, 'Fetch')
  assert.match(renderNotes([note('d', 'D', '![[d.svg]]')], [], { 'd.svg': svg(2000) })[0].html, /Enlarge/)
})
