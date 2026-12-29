import { DAYS, WEEKS, dayLabel, type DayId, type Exercise } from '../plan'
import { avgReps, bestOfWeek, fmtNum } from '../logic'
import { useData, type AppData } from '../store'
import { LineChart } from './LineChart'

const weeks = Array.from({ length: WEEKS }, (_, i) => i + 1)

const trend = (data: AppData, day: DayId, e: Exercise) =>
  weeks.map((week) => ({ week, kg: bestOfWeek(data, week, day, e).maxKg, reps: avgReps(data, week, day, e) }))

/** Wykres ciężaru i powtórzeń jednego ćwiczenia */
export function ExerciseCharts({ exercise: e, day }: { exercise: Exercise; day: DayId }) {
  const rows = trend(useData(), day, e)
  const xLabels = weeks.map((w) => `T${w}`)
  return (
    <>
      {rows.some((r) => r.kg != null) && (
        <LineChart xLabels={xLabels} series={[{ name: 'Max ciężar (kg)', color: 'var(--series-1)', values: rows.map((r) => r.kg) }]} />
      )}
      <LineChart
        xLabels={xLabels}
        unit="powt."
        series={[
          { name: `Średnio powtórzeń w serii${e.perSide ? ` (na ${e.perSide})` : ''}`, color: 'var(--series-2)', values: rows.map((r) => r.reps) },
        ]}
      />
    </>
  )
}

/** Pierwszy i ostatni zapisany tydzień każdego ćwiczenia */
export function ExerciseSummary({ onSelect }: { onSelect: (exId: string) => void }) {
  const data = useData()
  const fmt = (r: { kg: number | null; reps: number | null }) => `${r.kg != null ? `${fmtNum(r.kg)} kg × ` : ''}${fmtNum(r.reps)}`
  return (
    <section className="card">
      <div className="card-title">Postępy ćwiczeń</div>
      {DAYS.map((d) => (
        <div key={d.id} className="trend-day">
          <div className="eyebrow">{dayLabel(d)}</div>
          <ul className="trend-list">
            {d.blocks
              .flatMap((b) => b.exercises)
              .map((e) => {
                const rows = trend(data, d.id, e).filter((r) => r.reps != null)
                const first = rows[0]
                const last = rows[rows.length - 1]
                return (
                  <li key={e.id}>
                    <button onClick={() => onSelect(e.id)}>
                      <span>{e.name}</span>
                      <span className="trend-values">
                        {!first ? '–' : first === last ? `T${first.week}: ${fmt(first)}` : `T${first.week}: ${fmt(first)} → T${last.week}: ${fmt(last)}`}
                      </span>
                    </button>
                  </li>
                )
              })}
          </ul>
        </div>
      ))}
      <p className="muted small">Max ciężar × średnia liczba powtórzeń w serii. Dotknij ćwiczenia, żeby zobaczyć historię.</p>
    </section>
  )
}
