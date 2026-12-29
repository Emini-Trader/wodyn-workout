// Wspólne testy klienta synchronizacji: nieprawidłowe dane w chmurze zatrzymują synchronizację w obu planach.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type * as Store from '../src/store'
import type * as Sync from '../src/sync'
import type { AppData } from '../src/store'
import { BAD_WEEKS, SECRET, fakeBackend, serverEnv } from './fakes'

interface Setup {
  id: 'picp' | 'fit'
  store: typeof Store
  sync: typeof Sync
  /** prawidłowy lokalny dziennik */
  local: AppData
  setKey: (key: string) => void
}

export function syncGuardTests({ id, store, sync, local, setKey }: Setup) {
  const redisKey = `wodyn-${id}:data`
  const bad: unknown[] = [null, [], 'x', {}, ...BAD_WEEKS.map((weeks) => ({ ...local, weeks })), { ...local, v: 99 }, { ...local, plan: 'inny' }]
  const start = () => {
    serverEnv({ VITE_WORKOUT_PLAN: id })
    setKey(SECRET)
    store.store.replace(structuredClone(local))
  }
  const stopped = (label: string) => {
    const status = sync.getSyncStatus()
    assert.equal(status.state, 'error', label)
    assert.match(status.state === 'error' ? status.message : '', /synchronizacja zatrzymana, nic nie zapisano/, label)
    assert.deepEqual(store.store.get(), local, label)
  }

  test(`${id}: nieprawidłowe dane w chmurze zatrzymują synchronizację bez SET`, async () => {
    for (const remote of bad) {
      start()
      const { commands, db } = fakeBackend({ [redisKey]: remote })
      await sync.syncNow()
      stopped(JSON.stringify(remote))
      assert.deepEqual(commands, [['GET', redisKey]])
      assert.equal(db.get(redisKey), JSON.stringify(remote))
    }
  })

  test(`${id}: klient sam odrzuca nieprawidłową odpowiedź, nawet gdy serwer ją przepuści`, async () => {
    // null w polu data to prawidłowy pusty dziennik; brak pola albo inna odpowiedź już nie
    for (const body of [null, {}, [], ...bad.filter((x) => x !== null).map((data) => ({ data }))]) {
      start()
      const methods: string[] = []
      globalThis.fetch = (async (_: string, init: RequestInit = {}) => {
        methods.push(init.method ?? 'GET')
        return Response.json(body)
      }) as typeof fetch
      await sync.syncNow()
      stopped(JSON.stringify(body))
      assert.deepEqual(methods, ['GET'])
    }
  })

  test(`${id}: pusta chmura nadal przyjmuje pierwszy zapis`, async () => {
    start()
    const { commands, read } = fakeBackend()
    await sync.syncNow()
    assert.equal(sync.getSyncStatus().state, 'ok')
    assert.deepEqual(commands.map((c) => c[0]), ['GET', 'SET'])
    assert.deepEqual(read(redisKey), local)
  })

  test(`${id}: import odrzuca nieprawidłową strukturę`, () => {
    for (const x of bad) assert.throws(() => store.parseBackup(JSON.stringify(x)), JSON.stringify(x))
    assert.deepEqual(store.parseBackup(JSON.stringify(local)), local)
  })
}
