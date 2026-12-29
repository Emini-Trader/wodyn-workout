// Wodyn Workout Fit: 8 tygodni, 2 treningi tygodniowo (A i B na zmianę), 17 serii na sesję.
// Priorytet: nogi, pośladki, brzuch; uzupełnienie: ramiona i plecy. RIR 2–3, bez serii do upadku.
// Identyfikatory dni i ćwiczeń są kluczami zapisanych wyników – nie zmieniaj ich dla istniejących ćwiczeń.

import { exercise, rest, type Block, type Day, type DayId, type Exercise, type WeekInfo, type WorkoutPlan } from '../types.ts'

const LOWERING = '2–3 s w dół'
const CONTROLLED = 'kontrolowane'

const SET_REST = rest(90, 90, '90 s')
const BETWEEN = rest(15, 30, '15–30 s')
const TRANSITION = rest(60, 90, '60–90 s')

const ex = (day: DayId, code: string, name: string, sets: number, reps: [number, number], cue: string, extra: Partial<Exercise> = {}) =>
  exercise(day, code, name, sets, reps, [2, 3], LOWERING, { cue, ...extra })

const solo = (letter: string, title: string, e: Exercise): Block => ({
  letter,
  title,
  mode: 'SOLO',
  exercises: [e],
  rest: SET_REST,
  transition: TRANSITION,
})

const pair = (letter: string, title: string, exercises: [Exercise, Exercise], last = false): Block => ({
  letter,
  title,
  mode: 'DWUSERIA',
  exercises,
  between: BETWEEN,
  rest: SET_REST,
  ...(last ? {} : { transition: TRANSITION }),
})

const DAYS: Day[] = [
  {
    id: 'fit-a',
    short: 'Trening',
    session: 'A',
    title: 'Pośladki · plecy · brzuch',
    warmup: '5 minut na rowerku stacjonarnym i lekka seria wykroków.',
    blocks: [
      solo(
        'A',
        'Nogi i pośladki',
        ex('fit-a', 'A', 'Wykroki w tył', 3, [10, 10], 'Krok w tył, tułów stabilny, głowa w przedłużeniu kręgosłupa. W razie potrzeby przytrzymaj się podpory.', {
          perSide: 'nogę',
          bodyweight: true,
        }),
      ),
      solo('B', 'Pośladki', ex('fit-a', 'B', 'Hip thrust', 2, [12, 15], 'Łopatki oparte o ławkę, broda lekko schowana. Ruch z bioder, bez wyginania lędźwi i odchylania głowy.')),
      pair('C', 'Tył uda i plecy', [
        ex('fit-a', 'C1', 'Uginanie nóg siedząc', 2, [12, 15], 'Plecy oparte, biodra dociśnięte do siedziska.'),
        ex('fit-a', 'C2', 'Wiosłowanie z podparciem klatki', 2, [12, 15], 'Klatka na podparciu, szyja długa. Prowadź łokcie w tył i nie unoś barków do uszu.'),
      ]),
      pair('D', 'Pośladki boczne i klatka', [
        ex('fit-a', 'D1', 'Odwodzenie nóg na maszynie', 2, [15, 20], 'Plecy oparte, ruch płynny, bez odbijania ciężaru.'),
        ex('fit-a', 'D2', 'Wyciskanie na maszynie siedząc', 2, [12, 15], 'Plecy i głowa oparte, uchwyty na wysokości klatki, barki nisko.'),
      ]),
      pair(
        'E',
        'Triceps i brzuch',
        [
          ex('fit-a', 'E1', 'Prostowanie ramion na wyciągu – triceps', 2, [12, 15], 'Łokcie przy tułowiu, barki nisko, głowa prosto – nie wysuwaj jej do przodu.'),
          ex('fit-a', 'E2', 'Dead bug – ruch samych nóg', 2, [10, 10], 'Głowa cały czas na podłożu, lędźwie dociśnięte. Opuszczaj nogi na zmianę i nie wstrzymuj oddechu.', {
            tempo: CONTROLLED,
            perSide: 'stronę',
            bodyweight: true,
          }),
        ],
        true,
      ),
    ],
  },
  {
    id: 'fit-b',
    short: 'Trening',
    session: 'B',
    title: 'Nogi · pośladki · plecy · brzuch',
    warmup: '5 minut na rowerku stacjonarnym i lekka seria na suwnicy.',
    blocks: [
      solo('A', 'Nogi', ex('fit-b', 'A', 'Wypychanie nóg na suwnicy', 3, [12, 15], 'Plecy, biodra i głowa oparte. Nie blokuj kolan i nie odrywaj miednicy.')),
      solo(
        'B',
        'Pośladki',
        ex('fit-b', 'B', 'Kickback na maszynie', 2, [12, 15], 'Tułów podparty, wzrok w dół. Ruch z biodra, bez wyginania lędźwi.', { perSide: 'nogę' }),
      ),
      pair('C', 'Wewnętrzna strona ud i plecy', [
        ex('fit-b', 'C1', 'Przywodzenie nóg na maszynie', 2, [15, 20], 'Plecy oparte, zakres bez bólu w pachwinie.'),
        ex('fit-b', 'C2', 'Wiosłowanie z podparciem klatki, chwyt neutralny', 2, [12, 15], 'Dłonie do siebie, klatka na podparciu, szyja długa. Nie unoś barków do uszu.'),
      ]),
      pair('D', 'Przód uda i rotacja tułowia', [
        ex('fit-b', 'D1', 'Prostowanie nóg na maszynie', 2, [12, 15], 'Plecy oparte, bez zrywu w górnej fazie.'),
        ex('fit-b', 'D2', 'Torso rotation na maszynie', 2, [12, 12], 'Niewielki, kontrolowany zakres. Głowa obraca się razem z tułowiem, bez dokręcania na końcu.', {
          tempo: CONTROLLED,
          perSide: 'stronę',
        }),
      ]),
      pair(
        'E',
        'Biceps i brzuch',
        [
          ex('fit-b', 'E1', 'Uginanie ramion z hantlami siedząc', 2, [12, 15], 'Plecy oparte, łokcie przy tułowiu, barki nisko.'),
          ex('fit-b', 'E2', 'Naprzemienne wysuwanie pięt w leżeniu', 2, [12, 12], 'Głowa i lędźwie na podłożu. Wysuwaj piętę powoli, bez odrywania miednicy.', {
            tempo: CONTROLLED,
            perSide: 'stronę',
            bodyweight: true,
          }),
        ],
        true,
      ),
    ],
  },
]

const WEEK_INFO: WeekInfo[] = Array.from({ length: 8 }, (_, i) => {
  const n = i + 1
  if (n === 1)
    return { n, phase: 'Start', hint: 'Zacznij od dolnego zakresu powtórzeń i ciężaru, przy którym zostają 2–3 powtórzenia w zapasie.', rirBonus: 0 }
  if (n === 8) return { n, phase: 'Podsumowanie', hint: 'Ostatni tydzień – porównaj wyniki z tygodniem 1 w zakładce Postępy.', rirBonus: 0 }
  return {
    n,
    phase: 'Progresja',
    hint: 'Dokładaj powtórzenia w zakresie. Górny zakres we wszystkich seriach przy RIR 2–3? Możesz lekko zwiększyć ciężar.',
    rirBonus: 0,
  }
})

export const plan: WorkoutPlan = {
  id: 'fit',
  app: {
    title: 'Wodyn Workout Fit – dziennik',
    shortName: 'Wodyn Fit',
    description: 'Plan treningowy A / B, 2 razy w tygodniu przez 8 tygodni – dziennik serii i postępy.',
  },
  storage: {
    dataKey: 'wodyn-fit-v1',
    syncKey: 'wodyn-fit-sync-key',
    filePrefix: 'wodyn-fit-dziennik',
    // Inne `v` niż w starym formacie: także wersje aplikacji sprzed obsługi wielu planów odrzucą kopię Fit.
    version: 'fit-1',
    tag: 'fit',
  },
  csvColumns: ['plan', 'tydzien', 'trening', 'data', 'blok', 'kod', 'cwiczenie', 'seria', 'kg', 'powtorzenia', 'powtorzenia_na', 'rir', 'uwagi_sesji'],
  weeks: WEEK_INFO,
  days: DAYS,
  retired: [],
  modes: {
    SOLO: { label: 'Solo', how: 'Wszystkie serie jednego ćwiczenia po kolei, 90 s przerwy.' },
    DWUSERIA: { label: 'Dwuseria', how: 'Ruch 1 → 15–30 s → ruch 2 → 90 s → kolejna runda.' },
  },
  progression: {
    strict: true,
    upLabel: 'Możesz dołożyć ciężar',
    upText: 'wszystkie serie na górze zakresu przy RIR 2–3. Jeśli czujesz się dobrze, możesz lekko zwiększyć ciężar – to propozycja, nie obowiązek.',
    holdText: (e) =>
      `nie wszystkie serie miały ${e.reps[1]} ${e.perSide ? `powt. na ${e.perSide}` : 'powt.'} przy zapisanym RIR co najmniej ${e.rir[0]} – zostań przy tym obciążeniu i spokojnie dokładaj powtórzenia.`,
  },
  progress: { mainLifts: [], exerciseTrends: true },
  orderText: 'Treningi A i B na zmianę, w dowolne dni tygodnia.',
  safetyNote: 'Ból karku, drętwienie, mrowienie, zawroty głowy lub inny niepokojący objaw? Przerwij ćwiczenie.',
}
