import { Icon } from '../../components/Icon'
import { WEEK_INFO } from '../../plan'

export function Rules() {
  return (
    <>
      <section className="card rules">
        <div className="card-title">RIR i progresja</div>
        <p>
          <b>RIR</b> – powtórzenia w zapasie. Cel: 2–3 w bojach, 1–2 w wybranych akcesoriach.
        </p>
        <p>
          <b>Progresja</b> – gdy we wszystkich seriach osiągniesz górny zakres powtórzeń przy celu RIR, zwiększ ciężar. Nie zwiększaj
          wszystkiego naraz. Aplikacja podpowiada to znacznikiem <span className="pill good inline"><Icon name="up" size={12} /> Dołóż ciężar</span>.
        </p>
        <p>
          <b>e1RM</b> = ciężar × (1 + (powtórzenia + RIR) / 30) – orientacyjny trend siły, nie test maksymalny.
        </p>
      </section>

      <section className="card rules">
        <div className="card-title">Tempo</div>
        <dl className="tempo">
          <div>
            <dt>20X0</dt>
            <dd>2 s w dół, bez pauzy, dynamicznie w górę, bez pauzy</dd>
          </div>
          <div>
            <dt>21X0</dt>
            <dd>jak wyżej + 1 s pauzy na dole</dd>
          </div>
          <div>
            <dt>2010</dt>
            <dd>2 s w dół, 1 s w górę</dd>
          </div>
          <div>
            <dt>2011</dt>
            <dd>2 s w dół, 1 s w górę, 1 s napięcia na górze</dd>
          </div>
          <div>
            <dt>3010</dt>
            <dd>3 s w dół, bez pauzy, 1 s w górę</dd>
          </div>
          <div>
            <dt>reset</dt>
            <dd>ustaw pozycję przed każdym powtórzeniem</dd>
          </div>
        </dl>
      </section>

      <section className="card rules">
        <div className="card-title">Periodyzacja – 8 tygodni</div>
        <ol className="phases">
          {WEEK_INFO.map((w) => (
            <li key={w.n}>
              <span className="badge">{w.n}</span>
              <span>
                <b>{w.phase}</b>
                {w.n === 1 || w.n === 4 || w.n === 8 ? <span className="muted"> – {w.hint}</span> : null}
              </span>
            </li>
          ))}
        </ol>
        <p className="muted small">
          Źródło: wariant jednej sesji wg nagrania Wodyna (18:53–19:15), PICP L1 (seria / przerwy / tempo), PICP L2 (dobór ćwiczeń). Konkretne serie, RIR i rozkład A/B/C to adaptacja.
        </p>
      </section>
    </>
  )
}
