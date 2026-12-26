// Draws an Obsidian Excalidraw file as an SVG: same hand-drawn strokes, no Excalidraw in the browser.
// Covers what the drawings use: boxes, ellipses, diamonds, lines, arrows, pen strokes, frames and text.
import lz from 'lz-string'
import { getStroke } from 'perfect-freehand'
import rough from 'roughjs'

const gen = rough.generator()
const f = (n) => String(Math.round(n * 10) / 10)
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const color = (c) => (c && c !== 'transparent' ? c : undefined)

export const isDrawing = (text) => /^excalidraw-plugin:/m.test(text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '')

export const readScene = (text) => {
  const packed = text.match(/```compressed-json\n([\s\S]*?)```/)
  const json = packed ? lz.decompressFromBase64(packed[1].replace(/\s/g, '')) : text.match(/```json\n([\s\S]*?)```/)?.[1]
  if (!json) throw new Error('no drawing data found')
  return JSON.parse(json)
}

// the same settings Excalidraw gives rough.js, so a drawing looks as it does in Obsidian
const options = (e, over = {}) => {
  const max = Math.max(e.width, e.height)
  const min = Math.min(e.width, e.height)
  const linear = e.type === 'line' || e.type === 'arrow'
  const calm = !((max >= 20 && min >= 10) || (min >= 15 && e.roundness) || (linear && max >= 50))
  const solid = e.strokeStyle === 'solid'
  return {
    seed: e.seed || 1,
    stroke: e.strokeColor,
    strokeWidth: solid ? e.strokeWidth : e.strokeWidth + 0.5,
    strokeLineDash: { dashed: [8, 8 + e.strokeWidth], dotted: [1.5, 6 + e.strokeWidth] }[e.strokeStyle],
    disableMultiStroke: !solid,
    roughness: calm ? Math.min(e.roughness / (max < 10 ? 3 : 2), 2.5) : e.roughness,
    preserveVertices: e.roughness < 2,
    fillWeight: e.strokeWidth / 2,
    hachureGap: e.strokeWidth * 4,
    fillStyle: e.fillStyle,
    fill: color(e.backgroundColor),
    ...over,
  }
}

const paths = (drawable) =>
  gen
    .toPaths(drawable)
    .map((p, i) => {
      const dash = drawable.sets[i].type === 'path' && drawable.options.strokeLineDash
      const fill = color(p.fill === 'none' ? '' : p.fill)
      const d = p.d.replace(/-?\d+\.\d+(?:e-?\d+)?/g, (n) => f(Number(n)))
      const stroke = color(p.stroke === 'none' ? '' : p.stroke)
      return `<path d="${d}" fill="${fill ?? 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${f(p.strokeWidth)}"` : ''}${dash ? ` stroke-dasharray="${dash.join(' ')}"` : ''}/>`
    })
    .join('')

const radius = (e, side) => (e.roundness ? (e.roundness.type === 3 && side > 128 ? 32 : side * 0.25) : 0)

const box = (e) => {
  const { width: w, height: h } = e
  const r = radius(e, Math.min(w, h))
  if (!r) return paths(gen.rectangle(0, 0, w, h, options(e)))
  return paths(gen.path(`M ${r} 0 L ${w - r} 0 Q ${w} 0, ${w} ${r} L ${w} ${h - r} Q ${w} ${h}, ${w - r} ${h} L ${r} ${h} Q 0 ${h}, 0 ${h - r} L 0 ${r} Q 0 0, ${r} 0`, options(e)))
}

// right-angled arrows turn with a small curve
const elbow = (pts) => {
  let d = `M ${pts[0].join(' ')}`
  for (let i = 1; i < pts.length - 1; i++) {
    const toward = (to) => {
      const len = Math.hypot(to[0] - pts[i][0], to[1] - pts[i][1]) || 1
      const by = Math.min(16, len / 2) / len
      return [pts[i][0] + (to[0] - pts[i][0]) * by, pts[i][1] + (to[1] - pts[i][1]) * by].join(' ')
    }
    d += ` L ${toward(pts[i - 1])} Q ${pts[i].join(' ')}, ${toward(pts[i + 1])}`
  }
  return `${d} L ${pts.at(-1).join(' ')}`
}

const head = (e, drawable, kind, atEnd) => {
  const ops = drawable.sets.find((s) => s.type === 'path').ops
  const curves = ops.filter((o) => o.op === 'bcurveTo')
  const pts = e.points
  let [tip, from] = atEnd ? [pts.at(-1), pts.at(-2)] : [pts[0], pts[1]]
  // on a curved line the head follows the curve just before its tip
  if (e.roundness && !e.elbowed && pts.length > 2 && curves.length >= pts.length - 1) {
    const i = atEnd ? pts.length - 2 : 0
    const start = i ? curves[i - 1].data.slice(4) : ops[0].data
    const [a, b, c, d, x, y] = curves[i].data
    const t = atEnd ? 0.7 : 0.3
    const mix = (p0, p1, p2, p3) => (1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * p1 + 3 * t * t * (1 - t) * p2 + t ** 3 * p3
    from = [mix(start[0], a, c, x), mix(start[1], b, d, y)]
  }
  const [dx, dy] = [tip[0] - from[0], tip[1] - from[1]]
  const dist = Math.hypot(dx, dy) || 1
  const last = Math.hypot(...(atEnd ? [0, 1].map((k) => pts.at(-1)[k] - pts.at(-2)[k]) : [0, 1].map((k) => pts[1][k] - pts[0][k])))
  const size = Math.min(kind === 'arrow' ? 30 : 15, last / 2)
  const side = (deg) => {
    const a = Math.atan2(dy / dist, dx / dist) + Math.PI + (deg * Math.PI) / 180
    return [tip[0] + size * Math.cos(a), tip[1] + size * Math.sin(a)]
  }
  const o = options(e, { roughness: Math.min(1, e.roughness), strokeLineDash: undefined, fill: undefined })
  if (kind === 'arrow') return [20, -20].map((deg) => paths(gen.line(...side(deg), ...tip, o))).join('')
  if (kind === 'bar') return paths(gen.line(...side(90), ...side(-90), o))
  const solid = { ...o, fill: kind.endsWith('outline') ? undefined : e.strokeColor, fillStyle: 'solid' }
  if (/circle|dot/.test(kind)) return paths(gen.circle(...tip, size, solid))
  return paths(gen.polygon([tip, side(25), side(-25)], solid))
}

const line = (e) => {
  const pts = e.points
  const [a, b] = [pts[0], pts.at(-1)]
  const closed = pts.length > 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) <= 8
  const o = options(e, closed ? {} : { fill: undefined })
  const d = e.elbowed ? gen.path(elbow(pts), o) : e.roundness ? gen.curve(pts, o) : closed ? gen.polygon(pts, o) : gen.linearPath(pts, o)
  return paths(d) + (e.startArrowhead ? head(e, d, e.startArrowhead, false) : '') + (e.endArrowhead ? head(e, d, e.endArrowhead, true) : '')
}

const pen = (e) => {
  const outline = getStroke(e.simulatePressure ? e.points : e.points.map(([x, y], i) => [x, y, e.pressures[i]]), {
    simulatePressure: e.simulatePressure,
    size: e.strokeWidth * 4.25,
    thinning: 0.6,
    smoothing: 0.5,
    streamline: 0.5,
    last: true,
  })
  return `<path d="M${outline.map((p) => p.map(f).join(' ')).join('L')}Z" fill="${e.strokeColor}"/>`
}

const HAND = new Set([1, 5])
const text = (e) => {
  const lines = e.text.split('\n')
  const step = e.fontSize * (e.lineHeight ?? 1.25)
  const [x, anchor] = { center: [e.width / 2, 'middle'], right: [e.width, 'end'] }[e.textAlign] ?? [0, 'start']
  // from the top of a line to its baseline, with Excalifont's own measurements
  const base = (step - 1.26 * e.fontSize) / 2 + 0.886 * e.fontSize
  const cls = HAND.has(e.fontFamily) ? 'hand' : [3, 8].includes(e.fontFamily) ? 'mono' : 'sans'
  return lines
    .map((l, i) => (l.trim() ? `<text class="${cls}" x="${f(x)}" y="${f(i * step + base)}" font-size="${f(e.fontSize)}" fill="${e.strokeColor}" text-anchor="${anchor}">${esc(l)}</text>` : ''))
    .join('\n')
}

const DRAW = {
  rectangle: box,
  diamond: (e) => paths(gen.polygon([[e.width / 2, 0], [e.width, e.height / 2], [e.width / 2, e.height], [0, e.height / 2]], options(e))),
  ellipse: (e) => paths(gen.ellipse(e.width / 2, e.height / 2, e.width, e.height, options(e, { curveFitting: 1 }))),
  line,
  arrow: line,
  freedraw: pen,
  text,
  frame: (e) => `<rect width="${f(e.width)}" height="${f(e.height)}" rx="8" fill="none" stroke="#bbb" stroke-width="2"/>`,
}

/** The drawing as one <svg>. `skipped` names the kinds of element it could not draw. */
export const drawingSvg = (scene, title) => {
  const all = scene.elements.filter((e) => !e.isDeleted && e.opacity !== 0)
  const elements = all.filter((e) => DRAW[e.type])
  const skipped = [...new Set(all.filter((e) => !DRAW[e.type]).map((e) => e.type))]
  if (!elements.length) throw new Error('the drawing is empty')
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const e of elements) {
    // corners (or the points of a line), turned with the element
    const corners = e.points ?? [[0, 0], [e.width, 0], [0, e.height], [e.width, e.height]]
    const xs = corners.map((p) => p[0])
    const ys = corners.map((p) => p[1])
    e.mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]
    const [cos, sin] = [Math.cos(e.angle ?? 0), Math.sin(e.angle ?? 0)]
    for (const [px, py] of corners) {
      const [dx, dy] = [px - e.mid[0], py - e.mid[1]]
      const [x, y] = [e.x + e.mid[0] + dx * cos - dy * sin, e.y + e.mid[1] + dx * sin + dy * cos]
      x0 = Math.min(x0, x)
      y0 = Math.min(y0, y)
      x1 = Math.max(x1, x)
      y1 = Math.max(y1, y)
    }
  }
  const pad = 14
  const [w, h] = [x1 - x0 + pad * 2, y1 - y0 + pad * 2]
  const body = elements
    .map((e) => {
      const turn = e.angle ? ` rotate(${f((e.angle * 180) / Math.PI)} ${e.mid.map(f).join(' ')})` : ''
      const faded = e.opacity < 100 ? ` opacity="${e.opacity / 100}"` : ''
      return `<g transform="translate(${f(e.x - x0 + pad)} ${f(e.y - y0 + pad)})${turn}"${faded}>${DRAW[e.type](e)}</g>`
    })
    .join('\n')
  const svg = `<svg class="drawing" viewBox="0 0 ${f(w)} ${f(h)}" width="${f(w)}" height="${f(h)}" role="img" aria-label="Drawing: ${esc(title)}" fill="none" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">\n${body}\n</svg>\n`
  return { svg, skipped }
}
