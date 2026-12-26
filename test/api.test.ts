import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApi } from '../api/index.ts'
import type { Repo } from '../src/data/repo.ts'

const repo = (name: string): Repo => ({
  name,
  html_url: `https://github.com/x/${name}`,
  description: null,
  language: 'Vue',
  pushed_at: '2026-12-01T00:00:00Z',
  stargazers_count: 0,
})
const get = (api: ReturnType<typeof createApi>, path = '/api/github/recent') =>
  api.handle(new Request(`http://localhost${path}`))

test('returns the repos with a CDN cache header and no extra GitHub fields', async () => {
  const api = createApi(async () => [{ ...repo('a'), owner: { id: 1 } } as Repo])
  const res = await get(api)
  assert.equal(res.status, 200)
  assert.match(res.headers.get('cache-control')!, /s-maxage=1800/)
  assert.deepEqual(await res.json(), [repo('a')])
})

test('query strings and simultaneous requests do not cause more GitHub calls', async () => {
  let calls = 0
  const api = createApi(async () => (calls++, [repo('a')]))
  await Promise.all([get(api), get(api, '/api/github/recent?x=1')])
  await get(api, '/api/github/recent?x=2')
  assert.equal(calls, 1)
})

test('refreshes after ten minutes, and keeps the old list if GitHub is down by then', async () => {
  let time = 0
  let load = async () => [repo('old')]
  const api = createApi(() => load(), () => time)
  await get(api)
  time = 11 * 60 * 1000
  load = async () => { throw new Error('down') }
  const stale = await get(api)
  assert.equal(stale.status, 200)
  assert.doesNotMatch(stale.headers.get('cache-control')!, /s-maxage/)
  assert.equal((await stale.json())[0].name, 'old')
  load = async () => [repo('new')]
  assert.equal((await (await get(api)).json())[0].name, 'new')
})

test('answers 502, uncached and without internals, when GitHub fails and nothing is cached', async () => {
  const api = createApi(async () => { throw new Error('secret detail') })
  const res = await get(api)
  assert.equal(res.status, 502)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await res.json(), { error: 'GitHub is unavailable' })
})

test('unknown routes are a JSON 404, not the site page', async () => {
  const res = await get(createApi(async () => []), '/api/nope')
  assert.equal(res.status, 404)
  assert.deepEqual(await res.json(), { error: 'Not found' })
})
