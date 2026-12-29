// Plan treningowy na bazie arkusza „Plan Wodyn PICP – dziennik 8 tygodni”.
// Zmiany względem arkusza: poniedziałek E (łydki 3 serie zamiast 2), wtorek E (uginanie hantli na ławce skośnej zamiast łydek),
// czwartek: martwy ciąg 4 serie, B3–E nowy dobór ćwiczeń (blok D jako dwuseria) – łącznie 57 serii tygodniowo.
// Wartości RIR to cele bazowe (tydzień 2–8). W tygodniu 1 (kalibracja) do celu dodajemy +1 RIR.

import { exercise as ex, rest as r, type Day, type RetiredExercise, type WeekInfo, type WorkoutPlan } from '../types.ts'

const DAYS: Day[] = [
  {
    id: 'pon',
    weekday: 'Poniedziałek',
    short: 'PON',
    session: 'A',
    title: 'Przysiad · czworogłowe · barki',
    jsDay: 1,
    blocks: [
      {
        letter: 'A',
        title: 'Ciężkie przysiady',
        mode: 'SOLO',
        exercises: [ex('pon', 'A', 'Przysiad ze sztangą', 4, [3, 5], [2, 3], '20X0', { main: 'squat' })],
        rest: r(180, 240, '3–4 min'),
        transition: r(120, 180, '2–3 min'),
      },
      {
        letter: 'B',
        title: 'Czworogłowe',
        mode: 'DWUSERIA',
        exercises: [
          ex('pon', 'B1', 'Leg press', 2, [8, 12], [2, 3], '2010'),
          ex('pon', 'B2', 'Prostowanie nóg na maszynie', 2, [10, 15], [1, 2], '2010'),
        ],
        between: r(10, 15, '10–15 s'),
        rest: r(120, 180, '2–3 min'),
        transition: r(120, 120, '2 min'),
      },
      {
        letter: 'C',
        title: 'Plecy – uzupełnienie',
        mode: 'SOLO',
        exercises: [ex('pon', 'C', 'Ściąganie drążka wyciągu górnego', 2, [8, 12], [2, 2], '2010')],
        rest: r(90, 120, '90–120 s'),
        transition: r(90, 120, '90–120 s'),
      },
      {
        letter: 'D',
        title: 'Barki – akton boczny i tylny',
        mode: 'DWUSERIA',
        exercises: [
          ex('pon', 'D1', 'Unoszenie ramion bokiem', 2, [12, 15], [1, 2], '2010'),
          ex('pon', 'D2', 'Reverse pec deck', 2, [12, 15], [1, 2], '2010'),
        ],
        between: r(10, 15, '10–15 s'),
        rest: r(90, 120, '90–120 s'),
        transition: r(90, 90, '90 s'),
      },
      {
        letter: 'E',
        title: 'Łydki',
        mode: 'SOLO',
        exercises: [ex('pon', 'E', 'Wspięcia na palce stojąc', 3, [12, 15], [1, 2], '2011')],
        rest: r(60, 90, '60–90 s'),
        transition: r(60, 90, '60–90 s'),
      },
      {
        letter: 'F',
        title: 'Core',
        mode: 'SOLO',
        exercises: [
          ex('pon', 'F', 'Ab wheel / ćwiczenie brzucha', 2, [8, 12], [2, 2], 'kontrolowane', { bodyweight: true }),
        ],
        rest: r(60, 90, '60–90 s'),
      },
    ],
  },
  {
    id: 'wt',
    weekday: 'Wtorek',
    short: 'WT',
    session: 'C',
    title: 'Wyciskanie · góra ciała',
    jsDay: 2,
    blocks: [
      {
        letter: 'A',
        title: 'Para antagonistyczna: pchanie / przyciąganie',
        mode: 'ANTAGONIŚCI',
        exercises: [
          ex('wt', 'A1', 'Wyciskanie sztangi leżąc', 4, [3, 5], [2, 3], '21X0', { main: 'bench' }),
          ex('wt', 'A2', 'Wiosłowanie z podparciem klatki', 4, [6, 8], [2, 2], '2010'),
        ],
        between: r(90, 120, '90–120 s'),
        rest: r(90, 120, '90–120 s'),
        transition: r(120, 180, '2–3 min'),
      },
      {
        letter: 'B',
        title: 'Klatka – składanka hipertroficzna',
        mode: 'DWUSERIA',
        exercises: [
          ex('wt', 'B1', 'Wyciskanie hantli na skosie dodatnim', 2, [8, 10], [2, 2], '2010'),
          ex('wt', 'B2', 'Wyciskanie na maszynie poziomo', 2, [10, 12], [1, 2], '2010'),
        ],
        between: r(10, 15, '10–15 s'),
        rest: r(120, 180, '2–3 min'),
        transition: r(120, 120, '2 min'),
      },
      {
        letter: 'C',
        title: 'Mięśnie kulszowo-goleniowe',
        mode: 'SOLO',
        exercises: [ex('wt', 'C', 'Uginanie nóg siedząc', 3, [8, 12], [1, 2], '2010')],
        rest: r(90, 120, '90–120 s'),
        transition: r(90, 90, '90 s'),
      },
      {
        letter: 'D',
        title: 'Triceps',
        mode: 'SOLO',
        exercises: [ex('wt', 'D', 'Prostowanie ramion na triceps (wyciąg)', 2, [10, 12], [1, 2], '2010')],
        rest: r(60, 90, '60–90 s'),
        transition: r(90, 90, '90 s'),
      },
      {
        letter: 'E',
        title: 'Biceps',
        mode: 'SOLO',
        exercises: [ex('wt', 'E', 'Uginanie hantli na ławce skośnej', 2, [8, 12], [1, 2], '3010')],
        rest: r(90, 90, '90 s'),
      },
    ],
  },
  {
    id: 'czw',
    weekday: 'Czwartek',
    short: 'CZW',
    session: 'B',
    title: 'Martwy ciąg · grzbiet',
    jsDay: 4,
    blocks: [
      {
        letter: 'A',
        title: 'Ciężki martwy ciąg',
        mode: 'SOLO',
        exercises: [ex('czw', 'A', 'Martwy ciąg klasyczny', 4, [3, 5], [2, 3], 'reset', { main: 'deadlift' })],
        rest: r(180, 240, '3–4 min'),
        transition: r(120, 180, '2–3 min'),
      },
      {
        letter: 'B',
        title: 'Grzbiet – składanka Wodyna',
        mode: 'TRÓJSERIA',
        exercises: [
          // ten sam slot co wcześniejsze „Podciąganie lub wyciąg górny” – historia zostaje
          ex('czw', 'B1', 'Podciąganie chwytem neutralnym', 2, [6, 10], [2, 2], '2010', { bodyweight: true }),
          ex('czw', 'B2', 'Prostowanie ramion na wyciągu', 2, [10, 12], [1, 2], '2010'),
          // nowe ćwiczenie → nowy identyfikator (stare czw-B3 to wiosłowanie z podparciem klatki)
          ex('czw', 'B3', 'Wiosłowanie siedząc na wyciągu dolnym', 2, [8, 12], [1, 2], '2010', { id: 'czw-B3-wyciag' }),
        ],
        between: r(10, 15, '10–15 s'),
        rest: r(120, 180, '2–3 min'),
        transition: r(120, 120, '2 min'),
      },
      {
        letter: 'C',
        title: 'Klatka – izolacja',
        mode: 'SOLO',
        exercises: [ex('czw', 'C', 'Pec Deck / rozpiętki na maszynie', 3, [10, 12], [1, 2], '3010', { id: 'czw-C-pecdeck' })],
        rest: r(90, 120, '90–120 s'),
        transition: r(120, 120, '2 min'),
      },
      {
        letter: 'D',
        title: 'Przywodziciele i odwodziciele biodra',
        mode: 'DWUSERIA',
        exercises: [
          ex('czw', 'D1', 'Przywodziciele siedząc na maszynie', 2, [12, 15], [1, 2], '2010'),
          ex('czw', 'D2', 'Odwodziciele siedząc na maszynie', 2, [12, 15], [1, 2], '2010'),
        ],
        between: r(10, 15, '10–15 s'),
        rest: r(90, 120, '90–120 s'),
        transition: r(90, 90, '90 s'),
      },
      {
        letter: 'E',
        title: 'Biceps i mięsień ramienny',
        mode: 'SOLO',
        exercises: [ex('czw', 'E', 'Uginanie młotkowe hantlami', 2, [8, 12], [1, 2], '3010', { id: 'czw-E-mlotkowe' })],
        rest: r(90, 90, '90 s'),
      },
    ],
  },
]

const WEEKS = 8

/**
 * Ćwiczenia usunięte z planu. Ich zapisane wyniki zostają w danych (nie są kasowane ani przypisywane
 * nowym ćwiczeniom) – są widoczne w historii na ekranie Postępy i w eksporcie CSV,
 * ale nie liczą się do realizacji bieżącego planu ani do podpowiedzi progresji.
 */
const RETIRED: RetiredExercise[] = [
  { ...ex('czw', 'B3', 'Wiosłowanie z podparciem klatki', 2, [8, 12], [1, 2], '2010'), day: 'czw' },
  { ...ex('czw', 'C', 'Wyciskanie hantli na skosie dodatnim', 3, [8, 10], [2, 2], '2010'), day: 'czw' },
  { ...ex('czw', 'D', 'Uginanie nóg siedząc', 3, [8, 12], [1, 2], '2010'), day: 'czw' },
  { ...ex('czw', 'E', 'Uginanie ramion na biceps', 2, [8, 12], [1, 2], '2010'), day: 'czw' },
]

const WEEK_INFO: WeekInfo[] = Array.from({ length: WEEKS }, (_, i) => {
  const n = i + 1
  if (n === 1)
    return { n, phase: 'Kalibracja', hint: 'Dodaj 1 RIR do celu. Szukasz ciężarów roboczych, nie rekordów.', rirBonus: 1 }
  if (n === 4)
    return {
      n,
      phase: 'Kontrola zmęczenia',
      hint: 'Oceń regenerację. Jeśli zmęczenie się kumuluje, utrzymaj ciężary i opisz to w uwagach.',
      rirBonus: 0,
    }
  if (n === 8)
    return { n, phase: 'Ocena', hint: 'Ostatni tydzień – porównaj wyniki z tygodniem 1 w zakładce Postępy.', rirBonus: 0 }
  return {
    n,
    phase: 'Progresja',
    hint: 'Po górnym zakresie powtórzeń we wszystkich seriach przy celu RIR – dołóż ciężar.',
    rirBonus: 0,
  }
})

export const plan: WorkoutPlan = {
  id: 'picp',
  app: {
    title: 'Wodyn × PICP – dziennik',
    shortName: 'Wodyn',
    description: 'Plan treningowy PON A / WT C / CZW B – 8 tygodni, dziennik serii i postępy.',
  },
  // Klucze i format istniejących dzienników – zmiana odcięłaby użytkownika od zapisanych wyników.
  storage: {
    dataKey: 'wodyn-picp-v1',
    syncKey: 'wodyn-sync-key',
    filePrefix: 'wodyn-dziennik',
    version: 1,
  },
  csvColumns: ['tydzien', 'dzien', 'data', 'blok', 'kod', 'cwiczenie', 'seria', 'kg', 'powtorzenia', 'rir', 'e1rm', 'uwagi_sesji'],
  weeks: WEEK_INFO,
  days: DAYS,
  retired: RETIRED,
  modes: {
    SOLO: { label: 'Solo', how: 'Wszystkie serie jednego ćwiczenia po kolei.' },
    DWUSERIA: { label: 'Dwuseria', how: 'Ruch 1 → 10–15 s → ruch 2 → dłuższa przerwa → kolejna runda.' },
    TRÓJSERIA: { label: 'Trójseria', how: 'Ruch 1 → 10–15 s → ruch 2 → 10–15 s → ruch 3 → dłuższa przerwa → kolejna runda.' },
    ANTAGONIŚCI: { label: 'Antagoniści', how: 'A1 → 90–120 s → A2 → 90–120 s → A1. Utrzymuj wysoką jakość.' },
  },
  progression: {
    strict: false,
    upLabel: 'Dołóż ciężar',
    upText: 'wszystkie serie na górze zakresu – zwiększ ciężar.',
    holdText: (e) => `nie wszystkie serie osiągnęły ${e.reps[1]} powt. – zostań przy ciężarze i dokładaj powtórzenia.`,
  },
  progress: {
    mainLifts: [
      { id: 'squat', name: 'Przysiad', day: 'pon', exId: 'pon-A' },
      { id: 'bench', name: 'Wyciskanie leżąc', day: 'wt', exId: 'wt-A1' },
      { id: 'deadlift', name: 'Martwy ciąg', day: 'czw', exId: 'czw-A' },
    ],
    exerciseTrends: false,
  },
  orderText: 'Kolejność: PON A → WT C → CZW B.',
}
