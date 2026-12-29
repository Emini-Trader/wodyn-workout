import type { PlanId } from './ids.ts'

export type Mode = 'SOLO' | 'DWUSERIA' | 'TRÓJSERIA' | 'ANTAGONIŚCI'
/** Identyfikatory dni są kluczami zapisanych wyników – dni różnych planów nie mogą się powtarzać. */
export type DayId = 'pon' | 'wt' | 'czw' | 'fit-a' | 'fit-b'
export type MainLift = 'squat' | 'bench' | 'deadlift'

/** Przerwa: zakres w sekundach + etykieta jak w arkuszu */
export interface Rest {
  min: number
  max: number
  label: string
}

export interface Exercise {
  /** unikalny identyfikator slotu w planie, np. "pon-B1" */
  id: string
  code: string
  name: string
  sets: number
  reps: [number, number]
  rir: [number, number]
  tempo: string
  main?: MainLift
  /** ćwiczenie z masą ciała – kg opcjonalne */
  bodyweight?: boolean
  /** ćwiczenie jednostronne: powtórzenia liczone na nogę / stronę, jedna seria = obie strony */
  perSide?: 'nogę' | 'stronę'
  /** krótka wskazówka techniczna */
  cue?: string
}

export interface Block {
  letter: string
  title: string
  mode: Mode
  exercises: Exercise[]
  /** przerwa między ruchami w rundzie (dwuseria/trójseria/antagoniści) */
  between?: Rest
  /** przerwa między seriami (solo) lub między rundami */
  rest: Rest
  /** przerwa po ostatniej serii bloku, przed kolejnym blokiem (brak = koniec sesji) */
  transition?: Rest
}

export interface Day {
  id: DayId
  /** brak = plan nie narzuca dnia tygodnia */
  weekday?: string
  /** etykieta przed literą sesji, np. "PON" */
  short: string
  session: 'A' | 'B' | 'C'
  title: string
  /** dzień tygodnia JS (0 = niedziela) */
  jsDay?: number
  /** rozgrzewka – sam opis, nie liczy się do serii planu */
  warmup?: string
  blocks: Block[]
}

export interface WeekInfo {
  n: number
  phase: string
  hint: string
  rirBonus: number
}

export type RetiredExercise = Exercise & { day: DayId }

/** Kolumny eksportu CSV; nazwa jest nagłówkiem w pliku. */
export type CsvColumn =
  | 'plan'
  | 'tydzien'
  | 'dzien'
  | 'trening'
  | 'data'
  | 'blok'
  | 'kod'
  | 'cwiczenie'
  | 'seria'
  | 'kg'
  | 'powtorzenia'
  | 'powtorzenia_na'
  | 'rir'
  | 'e1rm'
  | 'uwagi_sesji'

/** Wszystko, czym plany różnią się od siebie. Reszta kodu to wspólny silnik. */
export interface WorkoutPlan {
  id: PlanId
  /** nazwy w HTML i na ekranie głównym telefonu; manifest PWA leży w public/ (picp) lub public-<id>/ */
  app: { title: string; shortName: string; description: string }
  storage: {
    /** klucz localStorage z dziennikiem */
    dataKey: string
    /** klucz localStorage z hasłem synchronizacji */
    syncKey: string
    /** początek nazwy plików kopii i eksportu */
    filePrefix: string
    /** wartość pola `v` w danych */
    version: 1 | 'fit-1'
    /** pole `plan` w danych; brak = historyczny format picp bez oznaczenia */
    tag?: PlanId
  }
  csvColumns: CsvColumn[]
  weeks: WeekInfo[]
  days: Day[]
  retired: RetiredExercise[]
  modes: Partial<Record<Mode, { label: string; how: string }>>
  progression: {
    /** true: sugestia ciężaru tylko przy zapisanym RIR i obciążeniu > 0 w każdej serii */
    strict: boolean
    upLabel: string
    upText: string
    holdText: (e: Exercise) => string
  }
  progress: {
    /** boje z osobnym wykresem e1RM */
    mainLifts: { id: MainLift; name: string; day: DayId; exId: string }[]
    /** wykresy ciężaru i powtórzeń oraz zestawienie wszystkich ćwiczeń */
    exerciseTrends: boolean
  }
  /** zdanie o kolejności treningów w zakładce Plan */
  orderText: string
  /** krótkie ostrzeżenie widoczne przed treningiem */
  safetyNote?: string
}

export const rest = (min: number, max: number, label: string): Rest => ({ min, max, label })

export const exercise = (
  day: DayId,
  code: string,
  name: string,
  sets: number,
  reps: [number, number],
  rir: [number, number],
  tempo: string,
  extra: Partial<Exercise> = {},
): Exercise => ({ id: `${day}-${code}`, code, name, sets, reps, rir, tempo, ...extra })
