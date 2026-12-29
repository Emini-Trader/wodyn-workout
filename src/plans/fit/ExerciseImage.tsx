import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from '../../components/Icon'
import type { Exercise } from '../types'
import { EXERCISE_IMAGES, imageSrc } from './images'
import './exercise-image.css'

/** Miniatura w nagłówku ćwiczenia, dotknięcie otwiera powiększenie. Warstwa wyłącznie prezentacyjna. */
export function ExerciseImage({ exercise: e }: { exercise: Exercise }) {
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const alt = EXERCISE_IMAGES[e.id]
  if (!alt || failed) return null
  return (
    <>
      <button ref={button} type="button" className="ex-thumb" onClick={() => setOpen(true)} aria-label={`Pokaż ilustrację: ${e.name}`} aria-haspopup="dialog">
        <img src={imageSrc(e.id)} alt={alt} width={720} height={540} decoding="async" onError={() => setFailed(true)} />
      </button>
      {open && (
        <Preview
          name={e.name}
          src={imageSrc(e.id)}
          alt={alt}
          onClose={() => {
            setOpen(false)
            // Safari nie ustawia fokusu na klikniętym przycisku, więc <dialog> sam by go nie przywrócił
            button.current?.focus({ preventScroll: true })
          }}
        />
      )}
    </>
  )
}

/** Natywny <dialog>: Escape, uwięzienie fokusu i nieaktywne tło zapewnia przeglądarka. Każde zamknięcie kończy się zdarzeniem close. */
function Preview({ name, src, alt, onClose }: { name: string; src: string; alt: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    if (!ref.current!.open) ref.current!.showModal()
    document.body.classList.add('no-scroll')
    return () => document.body.classList.remove('no-scroll')
  }, [])
  return (
    <dialog ref={ref} className="ex-preview" aria-labelledby={titleId} onClose={onClose} onClick={(ev) => ev.target === ev.currentTarget && ref.current!.close()}>
      <div className="ex-preview-body">
        <div className="ex-preview-head">
          <h2 id={titleId}>{name}</h2>
          <button type="button" className="icon-btn" onClick={() => ref.current!.close()} aria-label="Zamknij">
            <Icon name="x" />
          </button>
        </div>
        <img src={src} alt={alt} width={720} height={540} />
        <p className="muted small">Ilustracja poglądowa</p>
      </div>
    </dialog>
  )
}
