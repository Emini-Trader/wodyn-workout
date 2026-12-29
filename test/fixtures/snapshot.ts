// Zrzut całego zachowania logiki domenowej planu dla podanych danych. Ten sam kod uruchomiono na commicie
// ab55564 (main sprzed obsługi wielu planów), a wynik zapisano w picp-golden.json – patrz test/picp-compat.test.ts.
import type * as Logic from '../../src/logic'
import type * as Plan from '../../src/plan'
import type * as Store from '../../src/store'
import type { AppData } from '../../src/store'

export function snapshot(
  { plan, logic, store }: { plan: typeof Plan; logic: typeof Logic; store: typeof Store },
  data: AppData,
) {
  const weeks = Array.from({ length: plan.WEEKS }, (_, i) => i + 1)
  const exercises = [
    ...plan.allExercises().map(({ day, block: _, ...e }) => ({ ...e, day: day.id })),
    ...plan.RETIRED,
  ]
  const perWeek = <T>(fn: (e: (typeof exercises)[number], week: number) => T) =>
    Object.fromEntries(exercises.map((e) => [e.id, [...weeks, plan.WEEKS + 1].map((w) => fn(e, w))]))
  const later: AppData = { v: 1, updatedAt: data.updatedAt + 1, weeks: { ...data.weeks, 2: {}, 8: data.weeks[1] } }

  const result = {
    plan: {
      days: plan.DAYS,
      weeks: plan.WEEKS,
      retired: plan.RETIRED,
      weekInfo: plan.WEEK_INFO,
      modes: plan.MODE_INFO,
      mainLifts: plan.MAIN_LIFTS,
      setsPerWeek: plan.SETS_PER_WEEK,
    },
    csv: logic.toCSV(data),
    weekStats: weeks.map((w) => logic.weekStats(data, w)),
    sessionStats: weeks.map((w) => plan.DAYS.map((d) => logic.sessionStats(data, w, d.id))),
    nextSession: ['2026-01-05', '2026-02-02', '2026-02-03'].map((day) => logic.nextSession(data, day)),
    progression: perWeek((e, w) => logic.progression(data, w, e.day, e)),
    best: perWeek((e, w) => logic.bestOfWeek(data, w, e.day, e)),
    rir: perWeek((e, w) => plan.rirTarget(e, w)),
    previous: perWeek((e, w) => Array.from({ length: e.sets }, (_, i) => logic.previousSet(data, w, e.day, e.id, i))),
    e1rm: Object.values(data.weeks).map((w) =>
      Object.values(w).map((s) => Object.values(s!.sets).map((set) => logic.e1rm(set))),
    ),
    rests: plan.DAYS.map((d) =>
      d.blocks.map((b, bi) =>
        b.exercises.map((e, i) =>
          Array.from({ length: e.sets }, (_, round) => logic.restAfter(b, d.blocks[bi + 1], i, round)),
        ),
      ),
    ),
    merged: [store.mergeData(data, later), store.mergeData(later, data)],
    empty: JSON.stringify(store.emptyData()),
  }
  // undefined znika tak samo jak przy zapisie do pliku
  return JSON.parse(JSON.stringify(result)) as Record<keyof typeof result, unknown>
}
