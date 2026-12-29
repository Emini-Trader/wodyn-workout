import { useRef, useState } from 'react'
import { Rules } from '#active-plan/Rules'
import { MODE_INFO, PLAN, type Mode } from '../plan'
import { emptyData, mergeData, parseBackup, store, todayISO } from '../store'
import { toCSV } from '../logic'
import { getSyncKey, setSyncKey, syncNow, useSyncStatus } from '../sync'
import { Icon } from './Icon'

function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function MoreView() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [key, setKey] = useState(getSyncKey())
  const sync = useSyncStatus()

  const onImport = async (f: File) => {
    try {
      const parsed = parseBackup(await f.text())
      const replace = confirm('Zastąpić obecne dane zawartością pliku?\n\nOK – zastąp\nAnuluj – połącz z obecnymi danymi')
      store.replace(replace ? { ...parsed, updatedAt: Date.now() } : mergeData(store.get(), parsed), { local: true })
      setMsg('Zaimportowano dane.')
    } catch (e) {
      setMsg((e as Error).message)
    }
  }

  return (
    <div className="more">
      <header className="page-head">
        <h1>Zasady planu</h1>
      </header>

      <section className="card rules">
        <div className="card-title">Jak wykonywać bloki</div>
        <dl>
          {(Object.keys(MODE_INFO) as Mode[]).map((m) => (
            <div key={m}>
              <dt>
                <span className={`mode mode-${m === 'SOLO' ? 'solo' : m === 'DWUSERIA' ? 'super' : m === 'TRÓJSERIA' ? 'tri' : 'anta'}`}>{MODE_INFO[m].label}</span>
              </dt>
              <dd>{MODE_INFO[m].how}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Rules />

      <section className="card">
        <div className="card-title">Twoje dane</div>
        <p className="muted small">Wyniki zapisują się automatycznie w tej przeglądarce. Rób od czasu do czasu kopię albo włącz synchronizację.</p>
        <div className="btn-row">
          <button className="btn" onClick={() => download(`${PLAN.storage.filePrefix}-${todayISO()}.json`, JSON.stringify(store.get(), null, 2), 'application/json')}>
            <Icon name="download" size={18} /> Kopia (JSON)
          </button>
          <button className="btn" onClick={() => download(`${PLAN.storage.filePrefix}-${todayISO()}.csv`, '﻿' + toCSV(store.get()), 'text/csv;charset=utf-8')}>
            <Icon name="download" size={18} /> Eksport CSV
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={18} /> Wczytaj kopię
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
        </div>
        {msg && <p className="small">{msg}</p>}
      </section>

      <section className="card">
        <div className="card-title">
          <Icon name="cloud" size={18} /> Synchronizacja między urządzeniami
        </div>
        <p className="muted small">
          Opcjonalnie: po skonfigurowaniu bazy Upstash na Vercelu (instrukcja w README) wpisz tutaj hasło <code>SYNC_SECRET</code>. Dane będą wspólne dla telefonu i komputera.
        </p>
        <form
          className="sync-form"
          onSubmit={(e) => {
            e.preventDefault()
            setSyncKey(key.trim())
          }}
        >
          <input className="text" type="password" autoComplete="current-password" placeholder="Hasło synchronizacji" value={key} onChange={(e) => setKey(e.target.value)} />
          <button className="btn primary" type="submit">
            Zapisz
          </button>
        </form>
        <p className="small sync-status">
          {sync.state === 'off' && <span className="muted">Wyłączona – dane tylko na tym urządzeniu.</span>}
          {sync.state === 'syncing' && <span>Synchronizuję…</span>}
          {sync.state === 'ok' && <span className="ok">✓ Zsynchronizowano {new Date(sync.at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}</span>}
          {sync.state === 'error' && <span className="err">{sync.message}</span>}
          {sync.state !== 'off' && (
            <button className="link-btn" onClick={() => void syncNow()}>
              Synchronizuj teraz
            </button>
          )}
        </p>
      </section>

      <section className="card danger">
        <button
          className="btn danger-btn"
          onClick={() => {
            if (confirm('Usunąć wszystkie zapisane wyniki z tego urządzenia? Tej operacji nie można cofnąć.')) {
              setSyncKey('')
              setKey('')
              store.replace(emptyData())
              setMsg('Dane zostały usunięte.')
            }
          }}
        >
          Wyczyść wszystkie dane
        </button>
      </section>
    </div>
  )
}
