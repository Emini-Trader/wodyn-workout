// Atrapy przeglądarki, serwera i Redisa. Żaden test nie łączy się z siecią.
import { GET, PUT } from '../api/sync'

export function fakeStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial))
  const writes: string[] = []
  const storage = {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => {
      writes.push(k)
      items.set(k, v)
    },
    removeItem: (k: string) => {
      writes.push(k)
      items.delete(k)
    },
  }
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true })
  return { items, writes }
}

export const SECRET = 'haslo-testowe'
export const REDIS_URL = 'https://redis.test'

const VARS = /^(VITE_WORKOUT_PLAN|VERCEL_ENV|SYNC_SECRET|UPSTASH_REDIS_REST_.*|.*_REST_API_(URL|TOKEN))$/

/** Ustawia środowisko serwera od zera: domyślnie produkcja ze skonfigurowaną bazą i hasłem. undefined usuwa zmienną. */
export function serverEnv(vars: Record<string, string | undefined> = {}, configured = true) {
  for (const k of Object.keys(process.env)) if (VARS.test(k)) delete process.env[k]
  if (configured) Object.assign(process.env, { KV_REST_API_URL: REDIS_URL, KV_REST_API_TOKEN: 'token', SYNC_SECRET: SECRET })
  for (const [k, v] of Object.entries({ VERCEL_ENV: 'production', ...vars })) if (v !== undefined) process.env[k] = v
}

/** Redis w pamięci + przekierowanie /api/sync do prawdziwych handlerów */
export function fakeBackend(initial: Record<string, unknown> = {}) {
  const db = new Map(Object.entries(initial).map(([k, v]) => [k, JSON.stringify(v)]))
  const commands: string[][] = []
  globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    if (url === '/api/sync') {
      const request = new Request('https://app.test/api/sync', init)
      return init.method === 'PUT' ? PUT(request) : GET(request)
    }
    if (url !== REDIS_URL) throw new Error(`nieoczekiwane połączenie: ${url}`)
    const command = JSON.parse(String(init.body)) as string[]
    commands.push(command)
    const [op, key, value] = command
    if (op === 'SET') db.set(key, value)
    return Response.json({ result: op === 'GET' ? (db.get(key) ?? null) : 'OK' })
  }) as typeof fetch
  return { db, commands, read: (key: string) => JSON.parse(db.get(key) ?? 'null') as unknown }
}

/** Struktury, których `weeks` (przy poprawnej wersji i planie) nie mogą przejść walidacji */
export const BAD_WEEKS: unknown[] = [
  undefined,
  null,
  [],
  [{}],
  'x',
  1,
  true,
  { 1: null },
  { 1: [] },
  { 1: { d: null } },
  { 1: { d: [] } },
  { 1: { d: {} } },
  { 1: { d: { sets: null } } },
  { 1: { d: { sets: [] } } },
  { 1: { d: { sets: { 'x#0': null } } } },
  { 1: { d: { sets: { 'x#0': 5 } } } },
]

export const request = (method: 'GET' | 'PUT', body?: unknown, key = SECRET, headers: Record<string, string> = {}) =>
  new Request('https://app.test/api/sync', {
    method,
    headers: { 'x-sync-key': key, ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
