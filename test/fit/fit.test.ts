import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { AppData, SetLog } from '../../src/store'
import type { DayId, Exercise } from '../../src/plan'
import { plan as picpPlan } from '../../src/plans/picp/index'
import picpFixture from '../fixtures/picp-v1.json'
import { SECRET, fakeBackend, fakeStorage, serverEnv } from '../fakes'
import { syncGuardTests } from '../sync-guard'

const KEY = 'wodyn-fit-v1'
const picpRaw = JSON.stringify(picpFixture)
// w tej samej przeglądarce leży dziennik i hasło drugiego planu
const { items, writes } = fakeStorage({ 'wodyn-picp-v1': picpRaw, 'wodyn-sync-key': 'haslo-picp' })
const { DAYS, MODE_INFO, PLAN, RETIRED, SETS_PER_WEEK, WEEKS, allExercises, dayById, dayLabel, fmtRange, repsUnit, rirTarget, setsInDay } = await import('../../src/plan')
const logic = await import('../../src/logic')
const store = await import('../../src/store')
const sync = await import('../../src/sync')
const startWeeks = store.store.get().weeks

beforeEach(() => {
  store.store.replace(store.emptyData())
  items.delete('wodyn-fit-sync-key')
  writes.length = 0
})

const set = (kg: number | null, reps: number | null, rir: number | null): SetLog => ({ kg, reps, rir, t: 1 })
const ex = (id: string) => allExercises().find((e) => e.id === id)!
const log = (week: number, e: { id: string; day: { id: DayId } }, ...sets: SetLog[]): AppData => ({
  ...store.emptyData(),
  weeks: { [week]: { [e.day.id]: { sets: Object.fromEntries(sets.map((s, i) => [`${e.id}#${i}`, s])) } } },
})
const fullSession = (day: DayId, date: string) => ({
  date,
  sets: Object.fromEntries(dayById(day).blocks.flatMap((b) => b.exercises).flatMap((e) => Array.from({ length: e.sets }, (_, i) => [`${e.id}#${i}`, set(20, e.reps[1], 2)]))),
})

test('program: ćwiczenia, serie i powtórzenia zgodne ze specyfikacją', () => {
  const rows = (day: DayId) =>
    dayById(day).blocks.flatMap((b) => b.exercises.map((e) => `${e.code} ${b.mode} ${e.name} ${e.sets}x${fmtRange(e.reps)} ${repsUnit(e)}`))
  assert.deepEqual(rows('fit-a'), [
    'A SOLO Wykroki w tył 3x10 powt. na nogę',
    'B SOLO Hip thrust 2x12–15 powt.',
    'C1 DWUSERIA Uginanie nóg siedząc 2x12–15 powt.',
    'C2 DWUSERIA Wiosłowanie z podparciem klatki 2x12–15 powt.',
    'D1 DWUSERIA Odwodzenie nóg na maszynie 2x15–20 powt.',
    'D2 DWUSERIA Wyciskanie na maszynie siedząc 2x12–15 powt.',
    'E1 DWUSERIA Prostowanie ramion na wyciągu – triceps 2x12–15 powt.',
    'E2 DWUSERIA Dead bug – ruch samych nóg 2x10 powt. na stronę',
  ])
  assert.deepEqual(rows('fit-b'), [
    'A SOLO Wypychanie nóg na suwnicy 3x12–15 powt.',
    'B SOLO Kickback na maszynie 2x12–15 powt. na nogę',
    'C1 DWUSERIA Przywodzenie nóg na maszynie 2x15–20 powt.',
    'C2 DWUSERIA Wiosłowanie z podparciem klatki, chwyt neutralny 2x12–15 powt.',
    'D1 DWUSERIA Prostowanie nóg na maszynie 2x12–15 powt.',
    'D2 DWUSERIA Torso rotation na maszynie 2x12 powt. na stronę',
    'E1 DWUSERIA Uginanie ramion z hantlami siedząc 2x12–15 powt.',
    'E2 DWUSERIA Naprzemienne wysuwanie pięt w leżeniu 2x12 powt. na stronę',
  ])
})

test('program: 16 ćwiczeń, 17 serii na sesję, 34 tygodniowo, 16 sesji i 272 serie w cyklu', () => {
  assert.equal(allExercises().length, 16)
  assert.deepEqual(DAYS.map(setsInDay), [17, 17])
  assert.equal(SETS_PER_WEEK, 34)
  assert.equal(WEEKS, 8)
  assert.equal(WEEKS * DAYS.length, 16)
  assert.equal(WEEKS * SETS_PER_WEEK, 272)
  assert.deepEqual(DAYS.map(dayLabel), ['Trening A', 'Trening B'])
})

test('program: RIR 2–3 w każdym tygodniu, wskazówki, tryby i rozgrzewka opisane', () => {
  for (const e of allExercises()) {
    for (let w = 1; w <= WEEKS; w++) assert.deepEqual(rirTarget(e, w), [2, 3])
    assert.ok(e.cue, e.id)
    assert.ok(MODE_INFO[e.block.mode], e.block.mode)
    assert.equal(e.main, undefined)
  }
  for (const d of DAYS) assert.match(d.warmup!, /5 minut na rowerku stacjonarnym/)
})

test('identyfikatory są unikalne i rozłączne z planem picp', () => {
  const ids = allExercises().map((e) => e.id)
  assert.equal(new Set(ids).size, 16)
  const picpDays = new Set(picpPlan.days.map((d) => d.id))
  const picpIds = new Set([...picpPlan.days.flatMap((d) => d.blocks.flatMap((b) => b.exercises)), ...picpPlan.retired].map((e) => e.id))
  assert.ok(DAYS.every((d) => !picpDays.has(d.id)) && ids.every((id) => !picpIds.has(id)))
  const { dataKey, syncKey, filePrefix, version } = picpPlan.storage
  assert.ok(![dataKey, syncKey, filePrefix, version].some((v) => Object.values(PLAN.storage).includes(v as never)))
  assert.deepEqual(RETIRED, [])
})

test('przerwy i minutnik: pełna kolejność treningu', () => {
  for (const day of DAYS) {
    const steps: string[] = []
    day.blocks.forEach((b, bi) => {
      for (let round = 0; round < b.exercises[0].sets; round++)
        b.exercises.forEach((e, i) => {
          const { rest, next } = logic.restAfter(b, day.blocks[bi + 1], i, round)
          steps.push(`${e.code} → ${rest ? `${rest.min}-${rest.max}` : 'stop'} → ${next}`)
        })
    })
    const pair = (l: string, end: string) => [`${l}1 → 15-30 → ${l}2`, `${l}2 → 90-90 → runda 2`, `${l}1 → 15-30 → ${l}2`, `${l}2 → ${end}`]
    assert.deepEqual(steps, [
      'A → 90-90 → seria 2',
      'A → 90-90 → seria 3',
      'A → 60-90 → blok B',
      'B → 90-90 → seria 2',
      'B → 60-90 → blok C',
      ...pair('C', '60-90 → blok D'),
      ...pair('D', '60-90 → blok E'),
      ...pair('E', 'stop → koniec sesji'),
    ])
  }
})

test('kolejny trening: A i B na zmianę przez 16 sesji', () => {
  const data = store.emptyData()
  const order: string[] = []
  for (let i = 0; i < 16; i++) {
    const next = logic.nextSession(data, '2030-01-01')
    order.push(`${next.week}${next.day}`)
    ;(data.weeks[next.week] ??= {})[next.day] = fullSession(next.day, '2026-01-01')
  }
  assert.deepEqual(order, Array.from({ length: 8 }, (_, i) => [`${i + 1}fit-a`, `${i + 1}fit-b`]).flat())
  assert.deepEqual(Array.from({ length: 8 }, (_, i) => logic.weekStats(data, i + 1)), Array(8).fill({ done: 34, total: 34 }))
})

test('kolejny trening: rozpoczęty dziś zostaje otwarty', () => {
  const data = log(1, ex('fit-a-A'), set(null, 10, 2))
  data.weeks[1]['fit-a']!.date = '2026-02-01'
  assert.deepEqual(logic.nextSession(data, '2026-02-01'), { week: 1, day: 'fit-a' })
  assert.deepEqual(logic.nextSession(data, '2026-02-03'), { week: 1, day: 'fit-b' })
})

const kind = (e: Exercise & { day: { id: DayId } }, ...sets: SetLog[]) => logic.progression(log(1, e, ...sets), 2, e.day.id, e).kind

test('progresja: ciężar tylko przy górnym zakresie, zapisanym RIR ≥ 2 i obciążeniu', () => {
  const e = ex('fit-a-B') as never as Exercise & { day: { id: DayId } }
  const top = set(40, 15, 2)
  assert.equal(kind(e, top, top), 'up')
  assert.equal(kind(e, top, set(40, 15, 3)), 'up')
  assert.equal(kind(e, top, set(40, 14, 2)), 'hold')
  assert.equal(kind(e, top, set(40, 15, null)), 'hold')
  assert.equal(kind(e, top, set(40, 15, 1)), 'hold')
  assert.equal(kind(e, top, set(40, 20, 0)), 'hold') // trening do upadku nie jest premiowany
  assert.equal(kind(e, top), null)
  assert.equal(kind(e, top, set(null, 15, 2)), 'keep')
})

test('progresja: ćwiczenia bez obciążenia nigdy nie dostają sugestii ciężaru', () => {
  const free = allExercises().filter((e) => e.bodyweight)
  assert.deepEqual(free.map((e) => e.id), ['fit-a-A', 'fit-a-E2', 'fit-b-E2'])
  for (const e of free) {
    const sets = (kg: number | null) => Array.from({ length: e.sets }, () => set(kg, e.reps[1], 3))
    assert.equal(kind(e, ...sets(null)), 'keep')
    assert.equal(kind(e, ...sets(0)), 'keep')
    assert.equal(kind(e, ...sets(5)), 'up') // np. wykroki z hantlami
  }
})

test('statystyki i historia: jedna seria jednostronna = jedna seria', () => {
  const e = ex('fit-b-B')
  const data = log(3, e, set(10, 12, 2), set(12.5, 15, 2))
  assert.equal(logic.sessionStats(data, 3, 'fit-b').done, 2)
  assert.equal(logic.bestOfWeek(data, 3, 'fit-b', e).maxKg, 12.5)
  assert.equal(logic.avgReps(data, 3, 'fit-b', e), 13.5)
  assert.equal(logic.avgReps(data, 2, 'fit-b', e), null)
  assert.deepEqual(logic.previousSet(data, 4, 'fit-b', e.id, 1), { week: 3, set: set(12.5, 15, 2) })
})

test('CSV: oznaczony planem, bez e1RM i dni tygodnia', () => {
  const data = log(1, ex('fit-a-A'), set(null, 10, 2))
  data.weeks[1]['fit-a']!.date = '2026-02-01'
  assert.deepEqual(logic.toCSV(data).split('\n'), [
    'plan;tydzien;trening;data;blok;kod;cwiczenie;seria;kg;powtorzenia;powtorzenia_na;rir;uwagi_sesji',
    'fit;1;A;2026-02-01;A;A;Wykroki w tył;1;;10;nogę;2;',
  ])
})

test('kopia: eksport oznaczony planem, import odtwarza dane, obce kopie odrzucone', () => {
  store.updateSet(1, 'fit-a', 'fit-a-B#0', { kg: 40, reps: 12, rir: 2 })
  const file = JSON.stringify(store.store.get(), null, 2)
  assert.equal(JSON.parse(file).plan, 'fit')
  assert.deepEqual(store.parseBackup(file), store.store.get())

  assert.throws(() => store.parseBackup(picpRaw), /innego programu/)
  assert.throws(() => store.parseBackup(JSON.stringify({ v: 'fit-1', weeks: {} })), /innego programu/)
  for (const bad of ['', 'null', '{}', '[]']) assert.throws(() => store.parseBackup(bad), /nie jest kopia/)
  // warunek z wersji aplikacji sprzed obsługi wielu planów – np. po rollbacku picp
  assert.notEqual(JSON.parse(file).v, 1)
})

test('izolacja: Fit nie czyta ani nie zmienia dziennika i hasła picp w tej samej przeglądarce', async () => {
  assert.deepEqual(startWeeks, {})
  assert.equal(sync.getSyncKey(), '')
  store.updateSet(1, 'fit-a', 'fit-a-B#0', { kg: 40, reps: 12, rir: 2 })
  store.updateSessionMeta(1, 'fit-a', { notes: 'test' })
  fakeBackend()
  serverEnv({}, false)
  sync.setSyncKey(SECRET)
  await sync.syncNow()
  sync.setSyncKey('')
  store.store.replace(store.emptyData())
  assert.deepEqual(new Set(writes), new Set([KEY, 'wodyn-fit-sync-key']))
  assert.equal(items.get('wodyn-picp-v1'), picpRaw)
  assert.equal(items.get('wodyn-sync-key'), 'haslo-picp')
})

test('bez skonfigurowanej synchronizacji wyniki zapisują się lokalnie', async () => {
  serverEnv({ VITE_WORKOUT_PLAN: 'fit' }, false)
  const { commands } = fakeBackend()
  store.updateSet(1, 'fit-b', 'fit-b-A#0', { kg: 80, reps: 12, rir: 3 })
  await sync.syncNow()
  items.set('wodyn-fit-sync-key', SECRET)
  await sync.syncNow()
  assert.deepEqual(commands, [])
  assert.equal(JSON.parse(items.get(KEY)!).weeks[1]['fit-b'].sets['fit-b-A#0'].kg, 80)
})

test('synchronizacja: dwa urządzenia, tylko wodyn-fit:data', async () => {
  serverEnv({ VITE_WORKOUT_PLAN: 'fit' })
  const { read, db } = fakeBackend({ 'wodyn-picp:data': picpFixture })
  items.set('wodyn-fit-sync-key', SECRET)
  store.updateSet(1, 'fit-a', 'fit-a-B#0', { kg: 40, reps: 12, rir: 2 })
  const phone = store.store.get()
  await sync.syncNow()
  store.store.replace(store.emptyData())
  await sync.syncNow()
  assert.deepEqual(store.store.get(), phone)
  assert.deepEqual(read('wodyn-fit:data'), phone)
  assert.equal(db.get('wodyn-picp:data'), picpRaw)
})

test('synchronizacja: klient Fit przy serwerze picp niczego nie pobiera ani nie nadpisuje', async () => {
  serverEnv() // brak VITE_WORKOUT_PLAN po stronie serwera
  items.set('wodyn-fit-sync-key', SECRET)
  store.updateSet(1, 'fit-a', 'fit-a-B#0', { kg: 40, reps: 12, rir: 2 })
  const local = store.store.get()
  for (const initial of [{ 'wodyn-picp:data': picpFixture }, {}]) {
    const { commands } = fakeBackend(initial)
    await sync.syncNow()
    assert.deepEqual(commands, [['GET', 'wodyn-picp:data']])
    assert.deepEqual(store.store.get(), local)
  }
})

syncGuardTests({
  id: 'fit',
  store,
  sync,
  local: { ...store.emptyData(), weeks: { 1: { 'fit-a': fullSession('fit-a', '2026-02-01') } }, updatedAt: 1 },
  setKey: (key) => items.set('wodyn-fit-sync-key', key),
})
