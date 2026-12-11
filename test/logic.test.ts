import assert from 'node:assert/strict'
import { test } from 'node:test'
import { e1rm, nextSession, progression, restAfter, sessionStats, toCSV } from '../src/logic'
import { DAYS, RETIRED, dayById, setsInDay, type Block, type DayId, type Exercise, type Rest } from '../src/plan'
import { emptyData, setKey, type AppData, type SessionLog, type SetLog } from '../src/store'

const set = (kg: number | null, reps: number | null, rir: number | null): SetLog => ({ kg, reps, rir, t: 1 })

const dataWith = (...sessions: [week: number, day: DayId, session: SessionLog][]): AppData => {
  const data = emptyData()
  for (const [week, day, session] of sessions) (data.weeks[week] ??= {})[day] = session
  return data
}

/** Sesja z zapisanymi seriami podanych ćwiczeń (domyślnie komplet). */
const logged = (exercises: Exercise[], date?: string): SessionLog => ({
  date,
  sets: Object.fromEntries(
    exercises.flatMap((e) => Array.from({ length: e.sets }, (_, i) => [setKey(e.id, i), set(50, 8, 2)])),
  ),
})

const planned = (day: DayId) => dayById(day).blocks.flatMap((b) => b.exercises)
const retired = (day: DayId) => RETIRED.filter((e) => e.day === day)

test('e1rm: kg × (1 + (powt. + RIR) / 30), zaokrąglone do 0,1', () => {
  assert.equal(e1rm(set(100, 5, 2)), 123.3) // 123,333…
  assert.equal(e1rm(set(100, 3, 2)), 116.7) // 116,666…
  assert.equal(e1rm(set(0, 8, 2)), 0)
})

test('e1rm: niekompletne dane dają null', () => {
  for (const s of [undefined, null, set(null, 5, 2), set(100, null, 2), set(100, 5, null)]) assert.equal(e1rm(s), null)
})

const exercise: Exercise = { id: 'x', code: 'X', name: 'X', sets: 2, reps: [8, 12], rir: [2, 3], tempo: '2010' }

const history = (week: number, ...sets: SetLog[]): [number, DayId, SessionLog] => [
  week,
  'pon',
  { sets: Object.fromEntries(sets.map((s, i) => [setKey(exercise.id, i), s])) },
]

const suggest = (week: number, ...sessions: [number, DayId, SessionLog][]) =>
  progression(dataWith(...sessions), week, 'pon', exercise)

test('progression: up tylko gdy wszystkie serie mają górny zakres przy celu RIR', () => {
  const top = set(50, 12, 2)
  assert.deepEqual(suggest(3, history(2, top, top)), { kind: 'up', fromWeek: 2 })
  assert.deepEqual(suggest(3, history(2, top, set(50, 11, 2))), { kind: 'hold', fromWeek: 2 })
  assert.deepEqual(suggest(3, history(2, top, set(50, 12, 1))), { kind: 'hold', fromWeek: 2 })
})

test('progression: w tygodniu 1 (kalibracja) cel RIR jest o 1 wyższy', () => {
  const atBase = set(50, 12, 2)
  const atCalibration = set(50, 12, 3)
  assert.equal(suggest(2, history(1, atBase, atBase)).kind, 'hold')
  assert.equal(suggest(2, history(1, atCalibration, atCalibration)).kind, 'up')
})

test('progression: brak podpowiedzi bez historii i przy niepełnych seriach', () => {
  const top = set(50, 12, 3)
  assert.deepEqual(suggest(3), { kind: null })
  // niepełny ostatni tydzień nie pozwala sięgnąć po starszy, pełny
  assert.deepEqual(suggest(3, history(1, top, top), history(2, top)), { kind: null, fromWeek: 2 })
  assert.deepEqual(suggest(3, history(2, top, set(50, null, 3))), { kind: null, fromWeek: 2 })
  // tydzień całkiem pominięty – liczy się wcześniejszy
  assert.deepEqual(suggest(3, history(1, top, top)), { kind: 'up', fromWeek: 1 })
})

test('sessionStats: ćwiczenia archiwalne nie zawyżają realizacji', () => {
  const [first] = planned('czw')
  assert.ok(retired('czw').length > 0)
  const data = dataWith([1, 'czw', logged([first, ...retired('czw')], '2026-01-08')])

  assert.deepEqual(sessionStats(data, 1, 'czw'), {
    done: first.sets,
    total: setsInDay(dayById('czw')),
    date: '2026-01-08',
  })
})

test('nextSession: trwająca dziś, w przeciwnym razie kolejna', () => {
  const today = '2026-01-05'
  const [first, second] = DAYS
  assert.deepEqual(nextSession(emptyData(), today), { week: 1, day: first.id })

  const partial = dataWith([1, first.id, logged(planned(first.id).slice(0, 1), today)])
  assert.deepEqual(nextSession(partial, today), { week: 1, day: first.id })
  assert.deepEqual(nextSession(partial, '2026-01-06'), { week: 1, day: second.id })

  const complete = dataWith([1, first.id, logged(planned(first.id), today)])
  assert.deepEqual(nextSession(complete, today), { week: 1, day: second.id })
})

test('nextSession: same zapisy archiwalne nie przesuwają planu', () => {
  const data = dataWith([3, 'czw', logged(retired('czw'), '2026-01-22')])
  assert.deepEqual(nextSession(data, '2026-01-23'), { week: 1, day: DAYS[0].id })
})

const rest = (label: string): Rest => ({ min: 1, max: 1, label })

const block = (codes: string[], extra: Partial<Block> = {}): Block => ({
  letter: 'A',
  title: 'A',
  mode: 'SOLO',
  exercises: codes.map((code) => ({ ...exercise, id: code, code })),
  rest: rest('rest'),
  between: rest('between'),
  transition: rest('transition'),
  ...extra,
})

const nextBlock = block(['B'], { letter: 'B' })

test('restAfter: solo – między seriami, potem przejście do kolejnego bloku', () => {
  const solo = block(['A'])
  assert.deepEqual(restAfter(solo, nextBlock, 0, 0), { rest: solo.rest, next: 'seria 2' })
  assert.deepEqual(restAfter(solo, nextBlock, 0, 1), { rest: solo.transition, next: 'blok B' })
})

for (const codes of [
  ['A1', 'A2'],
  ['A1', 'A2', 'A3'],
]) {
  test(`restAfter: ${codes.length} ćwiczenia w rundzie`, () => {
    const b = block(codes)
    const last = codes.length - 1
    for (let i = 0; i < last; i++)
      assert.deepEqual(restAfter(b, nextBlock, i, 0), { rest: b.between, next: codes[i + 1] })
    assert.deepEqual(restAfter(b, nextBlock, last, 0), { rest: b.rest, next: 'runda 2' })
    assert.deepEqual(restAfter(b, nextBlock, last, 1), { rest: b.transition, next: 'blok B' })
  })
}

test('restAfter: koniec sesji po ostatnim bloku', () => {
  const end = { rest: null, next: 'koniec sesji' }
  assert.deepEqual(restAfter(block(['A'], { transition: undefined }), undefined, 0, 1), end)
  assert.deepEqual(restAfter(block(['A1', 'A2'], { transition: undefined }), undefined, 1, 1), end)
})

test('toCSV: cytuje średnik, cudzysłów i nową linię', () => {
  const [first] = planned('pon')
  for (const [notes, cell] of [
    ['a;b', '"a;b"'],
    ['tzw. "pauza"', '"tzw. ""pauza"""'],
    ['linia 1\nlinia 2', '"linia 1\nlinia 2"'],
    ['bez znaków specjalnych', 'bez znaków specjalnych'],
  ]) {
    const data = dataWith([1, 'pon', { date: '2026-01-05', notes, sets: { [setKey(first.id, 0)]: set(100, 5, 2) } }])
    const csv = toCSV(data)
    const header = csv.slice(0, csv.indexOf('\n'))
    assert.equal(
      csv.slice(header.length + 1),
      `1;Poniedziałek;2026-01-05;A;${first.code};${first.name};1;100;5;2;123.3;${cell}`,
    )
  }
})

test('toCSV: zawiera ćwiczenia archiwalne i oznacza je', () => {
  const old = retired('czw')
  const rows = toCSV(dataWith([2, 'czw', logged(old)]))
    .split('\n')
    .slice(1)
    .map((row) => row.split(';'))

  assert.equal(rows.length, old.reduce((n, e) => n + e.sets, 0))
  for (const e of old) assert.ok(rows.some((r) => r[4] === e.code && r[5] === `${e.name} (archiwalne)`))
})
