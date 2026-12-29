import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GET, PUT } from '../api/sync'
import { PLAN_IDS } from '../src/plans/ids'
import { plan as fitPlan } from '../src/plans/fit/index'
import { plan as picpPlan } from '../src/plans/picp/index'
import { BAD_WEEKS, fakeBackend, request, serverEnv } from './fakes'

const picp = { v: 1, weeks: { 1: { pon: { sets: {} } } }, updatedAt: 1 }
const fit = { v: 'fit-1', plan: 'fit', weeks: { 1: { 'fit-a': { sets: {} } } }, updatedAt: 1 }
const FIT = { VITE_WORKOUT_PLAN: 'fit' }

const status = async (res: Promise<Response>) => (await res).status

test('API i plany używają tego samego oznaczenia danych', async () => {
  for (const [plan, body] of [[picpPlan, picp], [fitPlan, fit]] as const) {
    assert.equal(body.v, plan.storage.version)
    assert.equal('plan' in body ? body.plan : undefined, plan.storage.tag)
    serverEnv({ VITE_WORKOUT_PLAN: plan.id })
    fakeBackend()
    assert.equal(await status(PUT(request('PUT', body))), 200)
  }
  assert.deepEqual([...PLAN_IDS], [picpPlan.id, fitPlan.id])
})

for (const vars of [{}, { VITE_WORKOUT_PLAN: 'picp' }] as Record<string, string>[])
  test(`picp ${JSON.stringify(vars)}: zapis i odczyt wodyn-picp:data`, async () => {
    serverEnv(vars)
    const { commands, db } = fakeBackend()
    assert.deepEqual(await (await GET(request('GET'))).json(), { data: null })
    assert.equal(await status(PUT(request('PUT', picp))), 200)
    assert.deepEqual(await (await GET(request('GET'))).json(), { data: picp })
    assert.deepEqual([...db.keys()], ['wodyn-picp:data'])
    assert.deepEqual(new Set(commands.map((c) => c[1])), new Set(['wodyn-picp:data']))
  })

test('fit: zapis i odczyt wyłącznie wodyn-fit:data, nawet we wspólnej bazie', async () => {
  serverEnv(FIT)
  const { read, commands } = fakeBackend({ 'wodyn-picp:data': picp })
  assert.deepEqual(await (await GET(request('GET'))).json(), { data: null })
  assert.equal(await status(PUT(request('PUT', fit))), 200)
  assert.deepEqual(read('wodyn-picp:data'), picp)
  assert.deepEqual(read('wodyn-fit:data'), fit)
  assert.ok(commands.every((c) => c[1] === 'wodyn-fit:data'))
})

test('dane innego planu są odrzucane przed dotknięciem bazy', async () => {
  for (const [vars, body, code] of [
    [{}, fit, 409],
    [{}, { ...fit, v: 1 }, 409],
    [{}, { v: 'fit-1', weeks: {} }, 400],
    [FIT, picp, 409],
    [FIT, { ...picp, plan: 'fit' }, 400],
    [FIT, { ...fit, plan: 'picp' }, 409],
  ] as const) {
    serverEnv(vars)
    const { commands } = fakeBackend()
    assert.equal(await status(PUT(request('PUT', body))), code, JSON.stringify([vars, body]))
    assert.deepEqual(commands, [])
  }
})

test('klient nie może wybrać planu w żądaniu', async () => {
  serverEnv()
  const { commands } = fakeBackend()
  const headers = { 'x-workout-plan': 'fit', plan: 'fit' }
  await GET(new Request('https://app.test/api/sync?plan=fit', { headers: { 'x-sync-key': 'haslo-testowe', ...headers } }))
  assert.deepEqual(commands, [['GET', 'wodyn-picp:data']])
})

for (const [name, plan, body] of [['picp', {}, picp], ['fit', FIT, fit]] as const) {
  test(`${name}: poza jednoznacznym VERCEL_ENV=production GET i PUT dają 501 bez połączenia z bazą`, async () => {
    for (const VERCEL_ENV of [undefined, '', 'preview', 'development', 'staging', 'Production', 'production ', 'PRODUCTION']) {
      serverEnv({ ...plan, VERCEL_ENV })
      const { commands } = fakeBackend()
      assert.equal(process.env.VERCEL_ENV, VERCEL_ENV)
      assert.equal(await status(GET(request('GET'))), 501, `GET ${VERCEL_ENV}`)
      assert.equal(await status(PUT(request('PUT', body))), 501, `PUT ${VERCEL_ENV}`)
      assert.deepEqual(commands, [], String(VERCEL_ENV))
    }
    serverEnv({ ...plan, VERCEL_ENV: 'production' })
    fakeBackend()
    assert.equal(await status(GET(request('GET'))), 200)
    assert.equal(await status(PUT(request('PUT', body))), 200)
  })

  test(`${name}: PUT odrzuca nieprawidłową strukturę, wersję i plan przed dotknięciem bazy`, async () => {
    serverEnv(plan)
    const { commands } = fakeBackend()
    for (const weeks of BAD_WEEKS) assert.equal(await status(PUT(request('PUT', { ...body, weeks }))), 400, JSON.stringify(weeks))
    for (const v of [undefined, null, 0, 2, '1', 'fit-2', name === 'picp' ? 'fit-1' : 1]) assert.equal(await status(PUT(request('PUT', { ...body, v }))), 400, `v=${v}`)
    for (const id of [null, '', 'inny', name === 'picp' ? 'fit' : 'picp']) assert.notEqual(await status(PUT(request('PUT', { ...body, plan: id }))), 200, `plan=${id}`)
    for (const other of [null, [], 'x', 1]) assert.notEqual(await status(PUT(request('PUT', other))), 200)
    assert.deepEqual(commands, [])
  })

  test(`${name}: GET zgłasza błąd zamiast zwracać nieprawidłowe dane z bazy`, async () => {
    serverEnv(plan)
    const key = `wodyn-${name}:data`
    for (const stored of [null, [], 'x', {}, ...BAD_WEEKS.map((weeks) => ({ ...body, weeks })), { ...body, v: 99 }, { ...body, plan: 'inny' }]) {
      fakeBackend({ [key]: stored })
      const res = await GET(request('GET'))
      assert.ok([409, 422].includes(res.status), `${res.status} ${JSON.stringify(stored)}`)
      assert.equal('data' in ((await res.json()) as object), false)
    }
    const { db } = fakeBackend()
    db.set(key, '{uszkodzony json')
    assert.equal(await status(GET(request('GET'))), 502)
  })
}

test('niepełna lub błędna konfiguracja = 501 bez połączenia z bazą', async () => {
  const cases: [string, () => void][] = [
    ['fit bez żadnych zmiennych', () => serverEnv(FIT, false)],
    ['fit bez bazy', () => serverEnv({ ...FIT, SYNC_SECRET: 'x' }, false)],
    ['fit bez hasła', () => serverEnv({ ...FIT, KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 't' }, false)],
    ['nieznany plan', () => serverEnv({ VITE_WORKOUT_PLAN: 'foo' })],
    ['pusty plan', () => serverEnv({ VITE_WORKOUT_PLAN: '' })],
    ['nazwa z prototypu', () => serverEnv({ VITE_WORKOUT_PLAN: 'constructor' })],
  ]
  for (const [name, setup] of cases) {
    setup()
    const { commands } = fakeBackend()
    assert.equal(await status(GET(request('GET'))), 501, name)
    assert.equal(await status(PUT(request('PUT', name.includes('fit') ? fit : picp))), 501, name)
    assert.deepEqual(commands, [], name)
  }
})

test('złe hasło i uszkodzone dane nie docierają do bazy', async () => {
  serverEnv()
  const { commands } = fakeBackend()
  assert.equal(await status(GET(request('GET', undefined, 'zle'))), 401)
  assert.equal(await status(PUT(request('PUT', picp, 'zle'))), 401)
  for (const body of [null, 1, 'x', {}, { v: 2, weeks: {} }, { v: 1 }]) assert.equal(await status(PUT(request('PUT', body))), 400)
  assert.deepEqual(commands, [])
})
