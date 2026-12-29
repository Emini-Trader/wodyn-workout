// Zgodność wsteczna planu picp. picp-v1.json to syntetyczny dziennik w formacie produkcyjnym (kilka tygodni, metadane,
// ćwiczenia archiwalne, wpisy niepełne), a picp-golden.json – wynik snapshot() policzony kodem z commita ab55564,
// czyli sprzed obsługi wielu planów. Nie regeneruj go bieżącym kodem: zmiana wyniku = zmiana działania aplikacji.
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { AppData } from '../src/store'
import { SECRET, fakeBackend, fakeStorage, serverEnv } from './fakes'
import golden from './fixtures/picp-golden.json'
import fixture from './fixtures/picp-v1.json'
import { snapshot } from './fixtures/snapshot'
import { syncGuardTests } from './sync-guard'

const KEY = 'wodyn-picp-v1'
const raw = JSON.stringify(fixture)
const journal = fixture as unknown as AppData

// store czyta localStorage przy imporcie, więc atrapa musi powstać wcześniej
const { items, writes } = fakeStorage({ [KEY]: raw })
const plan = await import('../src/plan')
const logic = await import('../src/logic')
const store = await import('../src/store')
const sync = await import('../src/sync')
const { WorkoutView } = await import('../src/components/WorkoutView')
const afterStart = { data: store.store.get(), stored: items.get(KEY), writes: [...writes] }

beforeEach(() => {
  store.store.replace(structuredClone(journal))
  items.delete('wodyn-sync-key')
  writes.length = 0
})

test('odczyt: dziennik v1 jest dostępny w całości, a samo uruchomienie niczego nie zapisuje', () => {
  assert.deepEqual(afterStart.data, journal)
  assert.equal(afterStart.stored, raw)
  assert.deepEqual(afterStart.writes, [])
})

const actual = snapshot({ plan, logic, store }, journal)
for (const part of Object.keys(golden) as (keyof typeof golden)[])
  test(`wynik identyczny jak przed zmianą: ${part}`, () => assert.deepEqual(actual[part], golden[part]))
test('wzorzec obejmuje wszystkie części zrzutu', () => assert.deepEqual(Object.keys(actual), Object.keys(golden)))

test('klucze i format danych bez zmian', () => {
  assert.deepEqual(plan.PLAN.storage, { dataKey: KEY, syncKey: 'wodyn-sync-key', filePrefix: 'wodyn-dziennik', version: 1 })
  assert.equal(JSON.stringify(store.emptyData()), '{"v":1,"weeks":{},"updatedAt":0}')
})

test('nowy wpis zmienia tylko swoją serię', () => {
  store.updateSet(6, 'wt', 'wt-A1#0', { kg: 90, reps: 5, rir: 2 })
  const saved = JSON.parse(items.get(KEY)!) as AppData
  assert.deepEqual(new Set(writes), new Set([KEY]))
  assert.equal(saved.weeks[6].wt!.sets['wt-A1#0'].kg, 90)
  assert.equal(saved.weeks[6].wt!.notes, 'sama uwaga')

  delete saved.weeks[6]
  const { 6: _, ...rest } = journal.weeks
  assert.deepEqual(saved.weeks, rest)
  assert.deepEqual(Object.keys(saved), ['v', 'weeks', 'updatedAt'])
})

test('kopia JSON: eksport i import odtwarzają dziennik bajt w bajt', () => {
  const file = JSON.stringify(store.store.get(), null, 2)
  assert.equal(file, JSON.stringify(fixture, null, 2))
  assert.equal(JSON.stringify(store.parseBackup(file)), raw)
})

test('import: kopia Fit i uszkodzone pliki są odrzucane', () => {
  const fit = { v: 'fit-1', plan: 'fit', weeks: {}, updatedAt: 1 }
  assert.throws(() => store.parseBackup(JSON.stringify(fit)), /innego programu/)
  assert.throws(() => store.parseBackup(JSON.stringify({ ...fit, v: 1 })), /innego programu/)
  assert.throws(() => store.parseBackup(JSON.stringify({ v: 'fit-1', weeks: {} })), /nie jest kopia/)
  for (const bad of ['', 'null', '[]', '{"v":2,"weeks":{}}']) assert.throws(() => store.parseBackup(bad), /nie jest kopia/)
})

test('synchronizacja: ten sam klucz Redis, format i treść', async () => {
  serverEnv()
  items.set('wodyn-sync-key', SECRET)
  const { db } = fakeBackend()
  await sync.syncNow()
  assert.deepEqual([...db.keys()], ['wodyn-picp:data'])
  assert.equal(db.get('wodyn-picp:data'), raw)
})

test('synchronizacja: puste urządzenie pobiera cały dziennik i nie nadpisuje chmury', async () => {
  serverEnv()
  items.set('wodyn-sync-key', SECRET)
  const { commands } = fakeBackend({ 'wodyn-picp:data': fixture })
  store.store.replace(store.emptyData())
  await sync.syncNow()
  assert.deepEqual(store.store.get().weeks, journal.weeks)
  assert.deepEqual(commands, [['GET', 'wodyn-picp:data']])
})

test('synchronizacja: danych innego planu nie scala ani nie nadpisuje', async () => {
  serverEnv()
  items.set('wodyn-sync-key', SECRET)
  const { commands } = fakeBackend({ 'wodyn-picp:data': { v: 'fit-1', plan: 'fit', weeks: {}, updatedAt: 1 } })
  await sync.syncNow()
  assert.deepEqual(commands, [['GET', 'wodyn-picp:data']])
  assert.deepEqual(store.store.get(), journal)
})

test('widok treningu bez ilustracji', () => {
  for (const { id: day } of plan.DAYS) {
    const html = renderToStaticMarkup(createElement(WorkoutView, { week: 6, day, onSelect: () => {} }))
    assert.match(html, /<div class="ex-head"><div class="ex-name-row">/)
    assert.doesNotMatch(html, /<img|<dialog|ilustracj/i)
  }
})

syncGuardTests({ id: 'picp', store, sync, local: journal, setKey: (key) => items.set('wodyn-sync-key', key) })
