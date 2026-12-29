import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import vm from 'node:vm'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { fakeStorage } from '../fakes'

fakeStorage()
const { DAYS, allExercises, dayById } = await import('../../src/plan')
const { WorkoutView } = await import('../../src/components/WorkoutView')
const { EXERCISE_IMAGES, imageSrc } = await import('../../src/plans/fit/images')

const root = resolve(import.meta.dirname, '../..') // z dist-test/fit
const dir = join(root, 'public-fit')
const ids = allExercises().map((e) => e.id)
const files = readdirSync(join(dir, 'exercises'))

test('każde z 16 ćwiczeń ma dokładnie jedną ilustrację i opis', () => {
  assert.equal(ids.length, 16)
  assert.deepEqual(Object.keys(EXERCISE_IMAGES).sort(), [...ids].sort())
  assert.deepEqual([...files].sort(), ids.map((id) => `${id}.webp`).sort())
  assert.equal(new Set(Object.values(EXERCISE_IMAGES)).size, 16)
  assert.equal(new Set(files.map((f) => createHash('sha256').update(readFileSync(join(dir, 'exercises', f))).digest('hex'))).size, 16)
})

test('pliki to WebP 720 × 540', () => {
  for (const f of files) {
    const b = readFileSync(join(dir, 'exercises', f))
    assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 16), 'RIFFWEBPVP8 ', f)
    assert.deepEqual([b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff], [720, 540], f)
  }
})

test('widok treningu: miniatura z etykietą przy każdym ćwiczeniu, powiększenie zamknięte', () => {
  for (const { id: day } of DAYS) {
    const html = renderToStaticMarkup(createElement(WorkoutView, { week: 1, day, onSelect: () => {} }))
    const exercises = dayById(day).blocks.flatMap((b) => b.exercises)
    assert.deepEqual([...html.matchAll(/<img src="([^"]+)"/g)].map((m) => m[1]), exercises.map((e) => imageSrc(e.id)))
    for (const e of exercises) {
      assert.ok(html.includes(`aria-label="Pokaż ilustrację: ${e.name}"`), e.name)
      assert.ok(html.includes(`alt="${EXERCISE_IMAGES[e.id]}"`), e.name)
    }
    assert.doesNotMatch(html, /<dialog/)
  }
})

/** Uruchamia prawdziwy public-fit/sw.js na atrapach cache i sieci. */
function serviceWorker(online: { value: boolean }, missing: string[] = []) {
  type Handler = (e: Record<string, unknown>) => void
  const handlers: Record<string, Handler> = {}
  const stores = new Map<string, Map<string, string>>([['wodyn-v1', new Map([['/index.html', 'stary']])]])
  const requests: string[] = []
  const path = (r: string | { url: string }) => new URL(typeof r === 'string' ? r : r.url, 'https://fit.test').pathname
  const fetchFake = async (r: string | { url: string }) => {
    requests.push(path(r))
    if (!online.value) throw new TypeError('offline')
    if (missing.includes(path(r))) return new Response('', { status: 404 })
    return new Response(path(r) === '/index.html' || path(r) === '/' ? '<script src="/assets/index-abc.js"></script><link href="/assets/index-abc.css">' : `treść ${path(r)}`)
  }
  const open = async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map())
    const store = stores.get(name)!
    const put = async (r: string | { url: string }, res: Response) => void store.set(path(r), await res.text())
    return {
      put,
      addAll: async (rs: { url: string }[]) => {
        const all = await Promise.all(rs.map(async (r) => [r, await fetchFake(r)] as const))
        if (all.some(([, res]) => !res.ok)) throw new TypeError('addAll')
        for (const [r, res] of all) await put(r, res)
      },
    }
  }
  const caches = {
    open,
    keys: async () => [...stores.keys()],
    delete: async (k: string) => stores.delete(k),
    match: async (r: string | { url: string }) => {
      for (const s of stores.values()) if (s.has(path(r))) return new Response(s.get(path(r)))
    },
  }
  class FakeRequest {
    url: string
    constructor(url: string) {
      this.url = new URL(url, 'https://fit.test').href
    }
  }
  const self = { addEventListener: (type: string, fn: Handler) => (handlers[type] = fn), skipWaiting: async () => {}, clients: { claim: async () => {} } }
  vm.runInNewContext(readFileSync(join(dir, 'sw.js'), 'utf8'), { self, caches, fetch: fetchFake, Request: FakeRequest, URL, location: { origin: 'https://fit.test' } })
  const dispatch = async (type: string, extra: Record<string, unknown> = {}) => {
    const waits: Promise<unknown>[] = []
    let response: Promise<Response> | undefined
    handlers[type]({ waitUntil: (p: Promise<unknown>) => waits.push(p), respondWith: (p: Promise<Response>) => (response = p), ...extra })
    const res = await response
    await Promise.all(waits)
    return res
  }
  const get = (url: string, mode = 'no-cors', method = 'GET') => dispatch('fetch', { request: { url: `https://fit.test${url}`, mode, method } })
  return { dispatch, get, stores, requests }
}

test('service worker: instalacja pobiera aplikację i 16 ilustracji, aktywacja usuwa stary cache', async () => {
  const online = { value: true }
  const sw = serviceWorker(online)
  await sw.dispatch('install')
  await sw.dispatch('activate')
  const [[name, cache], ...others] = [...sw.stores]
  assert.match(name, /^wodyn-fit-/)
  assert.deepEqual(others, [])
  assert.deepEqual(
    [...cache.keys()].sort(),
    ['/', '/index.html', '/manifest.webmanifest', '/icon.svg', '/assets/index-abc.js', '/assets/index-abc.css', ...ids.map(imageSrc)].sort(),
  )

  online.value = false
  sw.requests.length = 0
  for (const url of ['/assets/index-abc.js', ...ids.map(imageSrc)]) assert.equal(await (await sw.get(url))!.text(), `treść ${url}`)
  assert.deepEqual(sw.requests, []) // offline bez zbędnych żądań
  assert.match(await (await sw.get('/', 'navigate'))!.text(), /index-abc/)
  assert.equal(await sw.get('/api/sync'), undefined)
  assert.equal(await sw.get('/exercises/fit-a-A.webp', 'cors', 'PUT'), undefined)
})

test('service worker: niepełna instalacja nie usuwa poprzedniej wersji', async () => {
  const sw = serviceWorker({ value: true }, [imageSrc('fit-b-E2')])
  await assert.rejects(sw.dispatch('install'))
  assert.deepEqual([...sw.stores.get('wodyn-v1')!], [['/index.html', 'stary']])
})
