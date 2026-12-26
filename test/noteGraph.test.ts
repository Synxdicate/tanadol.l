import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fullGraph, localGraph, SETTLE, simulate } from '../src/data/noteGraph.ts'

const n = (slug: string, backlinks: string[] = [], tags: string[] = []) => ({ slug, title: slug, backlinks, tags })
const notes = [n('hub', [], ['net']), ...Array.from({ length: 18 }, (_, i) => n(`day${i}`, ['hub'], ['net'])), n('alone', [], ['maths']), n('odd', ['hub'], ['net', 'logic'])]

test('a local graph holds the note, its neighbours, theirs, and its own tags', () => {
  const g = localGraph(notes, 'day0')
  const depth = Object.fromEntries(g.nodes.map((v) => [v.id, v.depth]))
  assert.equal(depth.day0, 0)
  assert.equal(depth.hub, 1)
  assert.equal(depth.day5, 2)
  assert.equal(depth['#net'], 1)
  assert.ok(!('alone' in depth))
})

test('every edge joins nodes that are in the graph, and no note is left loose', () => {
  const g = fullGraph(notes)
  const ids = new Set(g.nodes.map((v) => v.id))
  assert.ok(g.edges.flat().every((id) => ids.has(id)))
  const joined = new Set(g.edges.flat())
  assert.deepEqual([...ids].filter((id) => !joined.has(id)), [])
})

for (const aspect of [0.7, 1, 1.8])
  test(`the graph opens settled, still, readable and the same each time (aspect ${aspect})`, () => {
    const run = () => {
      const s = simulate(fullGraph(notes), () => ({ hw: 50, hh: 20 }), aspect)
      s.sim.tick(SETTLE)
      return s
    }
    const { sim, nodes } = run()
    // the opening animation steps through the same path, so it ends where the camera expects
    const watched = simulate(fullGraph(notes), () => ({ hw: 50, hh: 20 }), aspect)
    for (let i = 0; i < SETTLE; i += 2) watched.sim.tick(2)
    assert.deepEqual(watched.nodes.map((v) => [v.x, v.y]), nodes.map((v) => [v.x, v.y]))
    const before = nodes.map((v) => [v.x, v.y])
    assert.deepEqual(run().nodes.map((v) => [v.x, v.y]), before)
    nodes.forEach((a, i) => {
      assert.ok(Number.isFinite(a.x + a.y))
      // labels may touch by a few pixels, never cover each other
      for (const b of nodes.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) > 88 || Math.abs(a.y - b.y) > 30, `${a.id} covers ${b.id}`)
    })
    assert.ok(sim.alpha() < 0.01)
  })
