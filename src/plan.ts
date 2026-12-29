// Aktywny plan treningowy – wspólny interfejs dla reszty aplikacji. Definicje planów są w src/plans/<id>/,
// a o tym, który trafia do bundla, decyduje VITE_WORKOUT_PLAN przy budowaniu (patrz vite-plan.ts).
import { plan } from '#active-plan/index'
import type { Block, Day, DayId, Exercise, Mode } from './plans/types'

export type { Block, Day, DayId, Exercise, MainLift, Mode, Rest, WeekInfo } from './plans/types'

export const PLAN = plan
export const DAYS = plan.days
export const WEEK_INFO = plan.weeks
export const WEEKS = WEEK_INFO.length
/** Ćwiczenia usunięte z planu – wyniki zostają w danych, historii i CSV, ale nie liczą się do realizacji. */
export const RETIRED = plan.retired
export const MODE_INFO = plan.modes as Record<Mode, { label: string; how: string }>
export const MAIN_LIFTS = plan.progress.mainLifts

export const dayById = (id: DayId) => DAYS.find((d) => d.id === id)!

export const allExercises = (): (Exercise & { day: Day; block: Block })[] =>
  DAYS.flatMap((day) => day.blocks.flatMap((block) => block.exercises.map((e) => ({ ...e, day, block }))))

export const setsInDay = (day: Day) => day.blocks.reduce((s, b) => s + b.exercises.reduce((a, e) => a + e.sets, 0), 0)

export const SETS_PER_WEEK = DAYS.reduce((s, d) => s + setsInDay(d), 0)

export const rirTarget = (e: Exercise, week: number): [number, number] => {
  const bonus = WEEK_INFO[week - 1]?.rirBonus ?? 0
  return [e.rir[0] + bonus, e.rir[1] + bonus]
}

export const fmtRange = ([a, b]: [number, number]) => (a === b ? `${a}` : `${a}–${b}`)

/** „powt.”, a dla ćwiczeń jednostronnych „powt. na nogę” / „powt. na stronę” */
export const repsUnit = (e: Exercise) => (e.perSide ? `powt. na ${e.perSide}` : 'powt.')

/** „Poniedziałek · Trening A” albo samo „Trening A”, gdy plan nie narzuca dni tygodnia */
export const dayLabel = (d: Day) => (d.weekday ? `${d.weekday} · Trening ${d.session}` : `Trening ${d.session}`)
