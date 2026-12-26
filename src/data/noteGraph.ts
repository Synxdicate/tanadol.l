// The notes graph: which notes link to each other, and where to draw them.
// The same notes always settle into the same picture, whether that is watched or not.
import { forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationNodeDatum } from 'd3-force'
import type { Note } from './renderNotes'

export interface GraphNode {
  id: string
  label: string
  /** undefined for tags */
  slug?: string
  /** steps from the note being read (0 = that note); 1 everywhere in the full graph */
  depth: number
}

export interface Graph {
  nodes: GraphNode[]
  edges: [from: string, to: string][]
}

type Linked = Pick<Note, 'slug' | 'title' | 'tags' | 'backlinks'>

const noteEdges = (notes: Linked[]) => notes.flatMap((n) => n.backlinks.map((b): [string, string] => [b, n.slug]))
const tagNode = (t: string): GraphNode => ({ id: '#' + t, label: '#' + t, depth: 1 })

/** Every note and tag. */
export function fullGraph(notes: Linked[]): Graph {
  const tags = [...new Set(notes.flatMap((n) => n.tags))]
  const tagsOf = new Map(notes.map((n) => [n.slug, n.tags]))
  return {
    nodes: [...notes.map((n) => ({ id: n.slug, slug: n.slug, label: n.title, depth: 1 })), ...tags.map(tagNode)],
    edges: [
      ...noteEdges(notes),
      // a tag already carried by a note that links here is left out, so index notes stand in for their folder
      ...notes.flatMap((n) => n.tags.filter((t) => !n.backlinks.some((b) => tagsOf.get(b)?.includes(t))).map((t): [string, string] => [n.slug, '#' + t])),
    ],
  }
}

/** One note, its tags, and the notes up to two links away. */
export function localGraph(notes: Linked[], slug: string): Graph {
  const me = notes.find((n) => n.slug === slug)
  if (!me) return { nodes: [], edges: [] }
  const all = noteEdges(notes)
  const depth = new Map([[slug, 0]])
  for (const step of [1, 2])
    for (const [a, b] of all)
      for (const [x, y] of [[a, b], [b, a]]) if (depth.get(x) === step - 1 && !depth.has(y)) depth.set(y, step)
  return {
    nodes: [...notes.filter((n) => depth.has(n.slug)).map((n) => ({ id: n.slug, slug: n.slug, label: n.title, depth: depth.get(n.slug)! })), ...me.tags.map(tagNode)],
    edges: [...all.filter(([a, b]) => depth.has(a) && depth.has(b)), ...me.tags.map((t): [string, string] => [slug, '#' + t])],
  }
}

export interface SimNode extends GraphNode, SimulationNodeDatum {
  x: number
  y: number
  /** half the width and height the node needs, label included */
  hw: number
  hh: number
}
export type SimLink = { source: SimNode; target: SimNode }

/** Pushes nodes apart whose labels would cover each other. */
function keepLabelsApart() {
  let nodes: SimNode[] = []
  // gentle while the nodes are still spreading out, firm once they slow down
  const force = (alpha: number) => {
    const firm = 0.4 * (1 - alpha)
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i]
        const b = nodes[j]
        const ox = a.hw + b.hw - Math.abs(a.x - b.x)
        const oy = a.hh + b.hh - Math.abs(a.y - b.y)
        if (ox <= 0 || oy <= 0) continue
        if (ox < oy) {
          const push = (a.x < b.x ? -ox : ox) * firm
          a.x += push
          b.x -= push
        } else {
          const push = (a.y < b.y ? -oy : oy) * firm
          a.y += push
          b.y -= push
        }
      }
  }
  force.initialize = (n: SimNode[]) => void (nodes = n)
  return force
}

/** Steps a new simulation needs before it is settled. */
export const SETTLE = 320

/** A stopped simulation, `aspect` being width / height. Run `sim.tick()` SETTLE times before drawing it. */
export function simulate(graph: Graph, size: (n: GraphNode) => { hw: number; hh: number }, aspect: number) {
  const nodes = graph.nodes.map((n) => ({ ...n, ...size(n) })) as SimNode[]
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const links: SimLink[] = graph.edges.map(([a, b]) => ({ source: byId.get(a)!, target: byId.get(b)! }))
  const pull = 0.07
  const sim = forceSimulation(nodes)
    .force('link', forceLink<SimNode, SimLink>(links).distance(80).strength(0.4))
    .force('charge', forceManyBody().strength(-260).distanceMax(320))
    // a wide frame gets a wide picture, a tall one a tall picture
    .force('x', forceX(0).strength(pull / Math.max(1, aspect)))
    .force('y', forceY(0).strength(pull * Math.min(3, Math.max(1, aspect))))
    .force('labels', keepLabelsApart())
    .stop()
  return { sim, nodes, links }
}
