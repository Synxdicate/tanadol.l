import assert from 'node:assert/strict'
import { test } from 'node:test'
import { around, covers, splitDay, topics } from '../src/data/noteTopics.ts'

const n = (title: string, folder: string, heads: string[] = [], text = '') =>
  ({ slug: title, title, folder, tags: [], html: '', text, backlinks: [], toc: heads.map((t) => ({ id: t, text: t, level: 2 })) })

test('topics come in reading order and an unknown folder is still listed', () => {
  assert.deepEqual(topics([n('a', 'Learning'), n('b', 'Zoo'), n('c', 'Networking/CCNA')]).map((t) => t.label), ['CCNA', 'Learning', 'Zoo'])
})

test('a lesson title splits into its day and its name', () => {
  assert.deepEqual(splitDay('Day 5&6 Ethernet LAN Switching'), { day: '5&6', name: 'Ethernet LAN Switching' })
  assert.deepEqual(splitDay('STP'), { day: '', name: 'STP' })
})

test('a note is described by its headings, unless they only repeat the title', () => {
  assert.equal(covers(n('Day 13 Subnetting (Part I)', 'x', ['Subnetting (Part I)', 'CIDR', 'commands'])), 'CIDR')
  assert.equal(covers(n('Day 8 IPv4 Addressing (Part II)', 'x', ['IPv4 Addressing (Part 2)', 'quiz'])), '')
})

test('a search result is cut between words and always holds the match', () => {
  const text = 'network address and netmask, then the broadcast address of every subnet in the example network follows here'
  const s = around(text, 'Broadcast')
  assert.ok(s.startsWith('…') && s.endsWith('…') && s.includes('broadcast'))
  for (const w of s.replaceAll('…', '').split(' ')) assert.ok(text.split(' ').includes(w), w)
  assert.equal(around('กขค'.repeat(20) + 'stp', 'stp'), '…stp')
})
