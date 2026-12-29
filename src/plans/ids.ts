export const PLAN_IDS = ['picp', 'fit'] as const
export type PlanId = (typeof PLAN_IDS)[number]

/**
 * Wartość zmiennej VITE_WORKOUT_PLAN → identyfikator planu.
 * Brak zmiennej = dotychczasowa aplikacja (picp). Każda inna nieznana wartość, także pusta, to błąd konfiguracji:
 * lepiej przerwać build niż po cichu wydać inny program.
 */
export function resolvePlanId(value: string | undefined): PlanId {
  if (value === undefined) return 'picp'
  const id = PLAN_IDS.find((p) => p === value)
  if (!id) throw new Error(`Nieznany plan VITE_WORKOUT_PLAN=${JSON.stringify(value)}. Dozwolone wartości: ${PLAN_IDS.join(', ')}.`)
  return id
}
