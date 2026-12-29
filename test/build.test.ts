// Prawdziwe buildy produkcyjne obu wariantów w katalogu tymczasowym.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { after, test } from 'node:test'

const root = resolve(import.meta.dirname, '..')
const tmp = mkdtempSync(join(tmpdir(), 'wodyn-build-'))
after(() => rmSync(tmp, { recursive: true, force: true }))

let n = 0
function build(plan: string | undefined, ...args: string[]) {
  const { VITE_WORKOUT_PLAN: _, NODE_TEST_CONTEXT: __, ...env } = process.env
  const out = join(tmp, String(n++))
  const res = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', out, ...args], {
    cwd: root,
    env: plan === undefined ? env : { ...env, VITE_WORKOUT_PLAN: plan },
    encoding: 'utf8',
  })
  const file = (name: string) => readFileSync(join(out, name), 'utf8')
  const files = () => readdirSync(out, { recursive: true, encoding: 'utf8' }).map((f) => f.replaceAll('\\', '/')).sort()
  const css = () => file(files().find((f) => f.endsWith('.css'))!)
  return { ok: res.status === 0, files, css, log: res.stdout + res.stderr, file, js: () => file(`assets/${readdirSync(join(out, 'assets')).find((f) => f.endsWith('.js'))}`) }
}

test('brak zmiennej i picp dają ten sam, dotychczasowy wariant', () => {
  const [none, picp] = [build(undefined), build('picp')]
  assert.ok(none.ok, none.log)
  assert.equal(none.js(), picp.js())
  for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'icon.svg']) assert.equal(none.file(f), picp.file(f))
  for (const f of ['manifest.webmanifest', 'sw.js', 'icon.svg']) assert.equal(none.file(f), readFileSync(join(root, 'public', f), 'utf8'))

  const html = none.file('index.html')
  assert.match(html, /<title>Wodyn × PICP – dziennik<\/title>/)
  assert.match(html, /apple-mobile-web-app-title" content="Wodyn"/)
  assert.match(html, /content="Plan treningowy PON A \/ WT C \/ CZW B – 8 tygodni, dziennik serii i postępy\."/)
  assert.equal(JSON.parse(none.file('manifest.webmanifest')).short_name, 'Wodyn')

  const js = none.js()
  for (const s of ['wodyn-picp-v1', 'wodyn-sync-key', 'Martwy ciąg klasyczny']) assert.ok(js.includes(s), s)
  assert.doesNotMatch(js + html, /wodyn-fit|fit-1|fit-a|Workout Fit|Kickback|Hip thrust/)

  // ilustracje Fit nie zostawiają śladu: ani plików, ani komponentu, ani stylów
  assert.deepEqual(
    none.files().filter((f) => !f.startsWith('assets/')),
    ['apple-touch-icon.png', 'assets', 'icon-192.png', 'icon-512.png', 'icon.svg', 'index.html', 'manifest.webmanifest', 'sw.js'],
  )
  assert.doesNotMatch(js + none.css() + none.file('sw.js'), /webp|exercises\/|ex-thumb|ex-preview|ilustracj|showModal/i)
  // service worker zainstalowany u użytkowników PICP
  assert.equal(createHash('sha256').update(none.file('sw.js')).digest('hex'), '9d405967974c8d0fbc734d8148a282207725baa1d1163627daf6c025fb864093')
})

test('fit: własna nazwa, manifest i klucze, bez treści planu picp', () => {
  const fit = build('fit')
  assert.ok(fit.ok, fit.log)
  assert.equal(build(undefined, '--mode', 'fit').js(), fit.js())

  const html = fit.file('index.html')
  assert.match(html, /<title>Wodyn Workout Fit – dziennik<\/title>/)
  assert.match(html, /apple-mobile-web-app-title" content="Wodyn Fit"/)
  const manifest = JSON.parse(fit.file('manifest.webmanifest'))
  assert.equal(manifest.name, 'Wodyn Workout Fit – dziennik treningowy')
  assert.equal(manifest.short_name, 'Wodyn Fit')
  assert.equal(fit.file('sw.js'), readFileSync(join(root, 'public-fit/sw.js'), 'utf8'))
  assert.equal(fit.files().filter((f) => /^exercises\/fit-[ab]-\w+\.webp$/.test(f)).length, 16)
  assert.notEqual(fit.file('icon.svg'), readFileSync(join(root, 'public/icon.svg'), 'utf8'))

  const js = fit.js()
  for (const s of ['wodyn-fit-v1', 'wodyn-fit-sync-key', 'wodyn-fit-dziennik', 'Hip thrust']) assert.ok(js.includes(s), s)
  assert.doesNotMatch(
    js + html + fit.file('manifest.webmanifest'),
    /wodyn-picp|wodyn-sync-key|wodyn-dziennik|PICP|PON A|WT C|CZW|Poniedziałek|Martwy|Przysiad|Wyciskanie leżąc|sztang|Trójseria|Antagoniści/,
  )
})

test('nieznana lub pusta wartość przerywa build', () => {
  for (const value of ['foo', 'Fit', 'picp ', '']) {
    const res = build(value)
    assert.equal(res.ok, false, JSON.stringify(value))
    assert.match(res.log, /Nieznany plan VITE_WORKOUT_PLAN/)
  }
})

test('w kodzie klienta nie ma sekretów w zmiennych VITE_*', () => {
  const js = build('fit').js() + build('picp').js()
  assert.doesNotMatch(js, /VITE_WORKOUT_PLAN|UPSTASH|REST_API_TOKEN/)
})
