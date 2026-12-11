import assert from 'node:assert/strict'
import { test } from 'node:test'
import { emptyData, isValidData, mergeData, type AppData, type SetLog } from '../src/store'

const set = (kg: number, t: number): SetLog => ({ kg, reps: 5, rir: 2, t })

const data = (weeks: AppData['weeks'], updatedAt = 0): AppData => ({ v: 1, weeks, updatedAt })

/** Scalenie w obu kolejnościach musi dać ten sam wynik (gdy znaczniki czasu się różnią). */
function mergeBoth(a: AppData, b: AppData): AppData {
  const merged = mergeData(a, b)
  assert.deepEqual(mergeData(b, a), merged)
  return merged
}

test('mergeData: seria po serii wygrywa nowszy znacznik t', () => {
  const a = data({ 1: { pon: { sets: { x: set(100, 20), y: set(50, 10), onlyA: set(1, 1) } } } }, 20)
  const b = data({ 1: { pon: { sets: { x: set(90, 10), y: set(60, 20), onlyB: set(2, 1) } } } }, 30)
  const merged = mergeBoth(a, b)

  assert.deepEqual(merged.weeks[1].pon!.sets, {
    x: set(100, 20),
    y: set(60, 20),
    onlyA: set(1, 1),
    onlyB: set(2, 1),
  })
  assert.equal(merged.updatedAt, 30)
})

test('mergeData: data i uwagi scalane niezależnie od serii', () => {
  const a = data({ 1: { pon: { date: '2026-01-05', notes: 'nowe', t: 20, sets: { x: set(90, 10) } } } })
  const b = data({ 1: { pon: { date: '2026-01-04', notes: 'stare', t: 10, sets: { x: set(100, 30) } } } })

  assert.deepEqual(mergeBoth(a, b).weeks[1].pon, {
    date: '2026-01-05',
    notes: 'nowe',
    t: 20,
    sets: { x: set(100, 30) },
  })
})

test('mergeData: metadane ze znacznikiem wygrywają z sesją bez niego', () => {
  const a = data({ 1: { pon: { sets: {} } } })
  const b = data({ 1: { pon: { date: '2026-01-05', notes: 'uwaga', t: 10, sets: {} } } })

  assert.equal(mergeBoth(a, b).weeks[1].pon!.notes, 'uwaga')
})

test('mergeData: zachowuje tygodnie i dni obecne tylko po jednej stronie', () => {
  const pon = { date: '2026-01-05', t: 1, sets: { x: set(1, 1) } }
  const wt = { notes: 'wt', t: 1, sets: { y: set(2, 1) } }
  const czw = { sets: { z: set(3, 1) } }

  const merged = mergeBoth(data({ 1: { pon } }), data({ 1: { wt }, 2: { czw } }))

  assert.deepEqual(merged.weeks, { 1: { pon, wt }, 2: { czw } })
})

test('mergeData: nie mutuje wejść ani nie współdzieli z nimi obiektów', () => {
  const a = data({ 1: { pon: { notes: 'a', t: 1, sets: { x: set(1, 2) } } }, 2: { wt: { sets: { y: set(2, 1) } } } })
  const b = data({ 1: { pon: { notes: 'b', t: 2, sets: { x: set(3, 1) } } }, 3: { czw: { sets: { z: set(4, 1) } } } })
  const before = structuredClone([a, b])

  const merged = mergeData(a, b)
  assert.deepEqual([a, b], before)

  merged.weeks[1].pon!.sets.x.kg = 999
  merged.weeks[2].wt!.sets.y.kg = 999
  merged.weeks[3].czw!.sets.z.kg = 999
  assert.deepEqual([a, b], before)
})

test('isValidData: przyjmuje poprawne dane', () => {
  assert.ok(isValidData(emptyData()))
  assert.ok(isValidData(data({ 1: { pon: { sets: { x: set(1, 1) } } } })))
})

test('isValidData: odrzuca niepoprawne struktury', () => {
  for (const x of [
    null,
    undefined,
    'tekst',
    1,
    {},
    { weeks: {} },
    { v: 2, weeks: {} },
    { v: '1', weeks: {} },
    { v: 1 },
    { v: 1, weeks: 'x' },
    { v: 1, weeks: null },
  ])
    assert.equal(isValidData(x), false, JSON.stringify(x))
})
