// Vercel Function: przechowuje dziennik treningowy w Upstash Redis (Vercel Marketplace → Upstash for Redis).
// Wymagane zmienne środowiskowe:
//   SYNC_SECRET                                 – dowolne hasło, wpisywane w aplikacji (Więcej → Synchronizacja)
//   <PREFIX>_REST_API_URL + <PREFIX>_REST_API_TOKEN – ustawiane automatycznie przez integrację Upstash
//   (dowolny prefiks, np. KV lub STORAGE; alternatywnie UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN)

//   VITE_WORKOUT_PLAN                           – ta sama zmienna, która wybiera plan przy budowaniu (brak = picp)

// Plik celowo nie importuje nic z src/ (Vercel kompiluje funkcje osobno); zgodność z planami pilnuje test/api-sync.test.ts.

/** Zbiór danych i format na plan. `tag` = wymagane pole `plan` w danych (picp: historyczny format bez pola). */
interface PlanData {
  dataKey: string
  version: unknown
  tag?: string
}
const PLANS: Record<string, PlanData> = {
  picp: { dataKey: 'wodyn-picp:data', version: 1 },
  fit: { dataKey: 'wodyn-fit:data', version: 'fit-1', tag: 'fit' },
}
const MAX_BYTES = 1_000_000

/** Szuka danych dostępowych Upstash niezależnie od prefiksu nadanego przy podłączaniu bazy (KV_, STORAGE_, …). */
function upstash(): { url: string; token: string } | null {
  const e = process.env
  if (e.UPSTASH_REDIS_REST_URL && e.UPSTASH_REDIS_REST_TOKEN) return { url: e.UPSTASH_REDIS_REST_URL, token: e.UPSTASH_REDIS_REST_TOKEN }
  const prefixes = Object.keys(e)
    .filter((k) => k.endsWith('_REST_API_URL'))
    .map((k) => k.slice(0, -'_REST_API_URL'.length))
    .sort((a, b) => (a === 'KV' ? -1 : b === 'KV' ? 1 : 0))
  for (const p of prefixes) {
    const url = e[`${p}_REST_API_URL`]
    const token = e[`${p}_REST_API_TOKEN`]
    if (url && token) return { url, token }
  }
  return null
}

/** Plan wybiera wyłącznie konfiguracja serwera, nigdy żądanie. Cokolwiek niejasnego = synchronizacja niedostępna (501). */
function env() {
  // Preview i vercel dev mogą dostać zmienne produkcyjnej bazy. Synchronizujemy tylko przy jednoznacznej produkcji:
  // brak VERCEL_ENV (wyłączone System Environment Variables) też oznacza odmowę.
  if (process.env.VERCEL_ENV !== 'production') return null
  const id = process.env.VITE_WORKOUT_PLAN ?? 'picp'
  const plan = Object.keys(PLANS).includes(id) ? PLANS[id] : null
  const db = upstash()
  const secret = process.env.SYNC_SECRET
  return plan && db && secret ? { url: db.url.replace(/\/$/, ''), token: db.token, secret, plan } : null
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  })

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** Ten sam kształt sprawdza isValidData w src/store.ts: weeks → tydzień → dzień → sets → seria. */
const isWeeks = (weeks: unknown) =>
  isObject(weeks) &&
  Object.values(weeks).every(
    (week) =>
      isObject(week) &&
      Object.values(week).every((day) => isObject(day) && isObject(day.sets) && Object.values(day.sets).every(isObject)),
  )

/** Problem z dziennikiem względem planu obsługiwanego przez serwer albo null, gdy jest prawidłowy */
function problem(data: unknown, plan: PlanData): 'wrong_plan' | 'bad_shape' | null {
  if (!isObject(data)) return 'bad_shape'
  if ((data.plan === undefined ? 'picp' : data.plan) !== (plan.tag ?? 'picp')) return 'wrong_plan'
  return data.v === plan.version && isWeeks(data.weeks) ? null : 'bad_shape'
}

async function redis(cfg: NonNullable<ReturnType<typeof env>>, command: (string | number)[]) {
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: { authorization: `Bearer ${cfg.token}`, 'content-type': 'application/json' },
    body: JSON.stringify(command),
  })
  if (!res.ok) throw new Error(`redis ${res.status}`)
  return ((await res.json()) as { result: unknown }).result
}

function guard(request: Request) {
  const cfg = env()
  if (!cfg) return { error: json({ error: 'not_configured' }, 501) }
  const key = request.headers.get('x-sync-key') ?? ''
  if (!safeEqual(key, cfg.secret)) return { error: json({ error: 'unauthorized' }, 401) }
  return { cfg }
}

export async function GET(request: Request) {
  const g = guard(request)
  if (!g.cfg) return g.error
  try {
    const raw = await redis(g.cfg, ['GET', g.cfg.plan.dataKey])
    if (raw === null) return json({ data: null })
    if (typeof raw !== 'string') throw new Error('unexpected redis result')
    // Błąd zamiast danych: klient (także starsza wersja) uznałby nieprawidłowe dane za pusty dziennik i je nadpisał.
    const data: unknown = JSON.parse(raw)
    const bad = problem(data, g.cfg.plan)
    return bad ? json({ error: bad }, bad === 'wrong_plan' ? 409 : 422) : json({ data })
  } catch {
    return json({ error: 'storage_error' }, 502)
  }
}

export async function PUT(request: Request) {
  const g = guard(request)
  if (!g.cfg) return g.error
  const text = await request.text()
  if (text.length > MAX_BYTES) return json({ error: 'too_large' }, 413)
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return json({ error: 'bad_json' }, 400)
  }
  const { plan } = g.cfg
  const bad = problem(body, plan)
  if (bad) return json({ error: bad }, bad === 'wrong_plan' ? 409 : 400)
  try {
    await redis(g.cfg, ['SET', plan.dataKey, text])
    return json({ ok: true })
  } catch {
    return json({ error: 'storage_error' }, 502)
  }
}
