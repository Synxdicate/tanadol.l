import assert from 'node:assert/strict'
import { test } from 'node:test'
import lz from 'lz-string'
// @ts-expect-error plain JavaScript, shared with the publishing script
import { drawingSvg, isDrawing, readScene } from '../scripts/excalidraw.mjs'

const base = { x: 0, y: 0, width: 100, height: 50, angle: 0, opacity: 100, seed: 1, strokeColor: '#1e1e1e', backgroundColor: 'transparent', fillStyle: 'solid', strokeStyle: 'solid', strokeWidth: 2, roughness: 1, roundness: null }
const scene = {
  elements: [
    { ...base, type: 'rectangle' },
    { ...base, type: 'text', text: 'a < b\nอ่าน', fontSize: 20, fontFamily: 5, textAlign: 'left' },
    { ...base, type: 'arrow', x: 200, points: [[0, 0], [-300, 0]], endArrowhead: 'arrow' },
    { ...base, type: 'text', text: 'deleted', isDeleted: true },
    { ...base, type: 'embeddable' },
  ],
}

test('a compressed drawing is read back and drawn', () => {
  const file = `---\n\nexcalidraw-plugin: parsed\n---\n\`\`\`compressed-json\n${lz.compressToBase64(JSON.stringify(scene)).replace(/(.{60})/g, '$1\n\n')}\n\`\`\``
  assert.ok(isDrawing(file))
  assert.ok(!isDrawing('---\npublish: true\n---\nexcalidraw-plugin: x'))
  const { svg, skipped } = drawingSvg(readScene(file), 'T "1"')
  assert.match(svg, /a &lt; b/)
  assert.match(svg, /อ่าน/)
  assert.doesNotMatch(svg, /deleted|NaN|undefined/)
  assert.match(svg, /aria-label="Drawing: T &quot;1&quot;"/)
  // from x -100 (the arrow points left) to 200, plus the margins
  assert.match(svg, /viewBox="0 0 328 /)
  assert.deepEqual(skipped, ['embeddable'])
})
