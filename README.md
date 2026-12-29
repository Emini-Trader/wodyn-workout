# Wodyn Workout – dziennik treningowy (8 tygodni)

Jeden kod aplikacji, dwa niezależne programy. O tym, który trafia do builda, decyduje zmienna `VITE_WORKOUT_PLAN`:

| Wartość | Program | Nazwa na telefonie |
|---|---|---|
| brak zmiennej lub `picp` | **Wodyn × PICP** – 3 treningi, 57 serii tygodniowo | Wodyn |
| `fit` | **Wodyn Workout Fit** – 2 treningi (A / B), 34 serie tygodniowo | Wodyn Fit |
| cokolwiek innego (także pusta wartość) | build kończy się błędem | – |

Każdy program to osobny projekt na Vercelu, z osobnym adresem, historią i synchronizacją. Uruchomienie drugiego projektu, checklista i rollback: [docs/wdrozenie.md](docs/wdrozenie.md).

## Program PICP

Zbudowany na bazie arkusza *Plan Wodyn PICP – dziennik 8 tygodni*.
Plan PON A / WT C / CZW B, 57 serii tygodniowo (19 + 19 + 19), zapis kg / powtórzeń / RIR seria po serii, postępy tydzień do tygodnia.

| Dzień | Trening | Bloki | Serie |
|---|---|---|---:|
| Poniedziałek | **A** – przysiad · czworogłowe · barki | A przysiad · B1/B2 leg press + prostowanie nóg · C ściąganie drążka · D1/D2 unoszenie bokiem + reverse pec deck · E wspięcia na palce stojąc (3 serie) · F ab wheel | 19 |
| Wtorek | **C** – wyciskanie · góra ciała | A1/A2 wyciskanie leżąc + wiosłowanie z podparciem klatki · B1/B2 hantle skos + maszyna · C uginanie nóg siedząc · D triceps na wyciągu · E uginanie hantli na ławce skośnej | 19 |
| Czwartek | **B** – martwy ciąg · grzbiet | A martwy ciąg (4 serie) · B1/B2/B3 podciąganie neutralne + prostowanie ramion na wyciągu + wiosłowanie na wyciągu dolnym · C pec deck · D1/D2 przywodziciele + odwodziciele · E uginanie młotkowe | 19 |
| | | **Razem** | **57** |

Tydzień 1 to kalibracja (+1 RIR do celu), tydzień 4 kontrola zmęczenia, tydzień 8 ocena. Szczegóły (serie, powtórzenia, RIR, tempo, przerwy) są w zakładce **Plan** i w `src/plans/picp/index.ts`.

Zmiany względem pierwotnego arkusza: w poniedziałek wspięcia na palce stojąc mają 3 serie zamiast 2, we wtorek blok E to uginanie hantli na ławce skośnej zamiast wspięć na palce siedząc, a w czwartek martwy ciąg ma 4 serie zamiast 3 i zmieniono dobór ćwiczeń w blokach B3–E (blok D jest teraz dwuserią).

## Program Fit

8 tygodni, treningi A i B na zmianę w dowolne dni, 17 serii i 40–45 minut na sesję. Priorytet: nogi, pośladki, brzuch. RIR 2–3, bez serii do upadku. Szczegóły są w `src/plans/fit/index.ts`.

Różnice w działaniu względem PICP:

- **Ćwiczenia jednostronne** – jedna seria to obie strony, a wpisane powtórzenia dotyczą jednej nogi / strony.
- **Progresja** – „Możesz dołożyć ciężar” pojawia się tylko, gdy każda seria ma górny zakres, zapisany RIR ≥ 2 i obciążenie większe od zera.
- **Postępy** – wykresy ciężaru i powtórzeń każdego ćwiczenia zamiast e1RM trzech bojów.
- **Trening** – rozgrzewka (bez zapisywania), wskazówki techniczne i ilustracja poglądowa przy każdym ćwiczeniu (dotknięcie powiększa).
- **Offline** – całość, razem z ilustracjami, działa bez sieci już po pierwszym uruchomieniu online.

Ilustracje leżą w `public-fit/exercises/<id ćwiczenia>.webp`, a ich opisy w `src/plans/fit/images.ts`. Po podmianie obrazu podbij wersję `CACHE` w `public-fit/sw.js`, inaczej zainstalowana aplikacja zostanie przy starym.

## Co jest w środku

Opis dotyczy planu PICP; Fit ma te same zakładki i mechanizmy.

| Zakładka | Do czego |
|---|---|
| **Trening** | Otwiera się od razu na następnym treningu do zrobienia. Wybór tygodnia (1–8) i dnia (PON A / WT C / CZW B), „Plan dnia” w skrócie, bloki z seriami do wpisania. |
| **Plan** | Cały plan tygodnia czytelnie, blokami, z przerwami. Przełącznik celów RIR: tydzień 1 (kalibracja, +1 RIR) i tygodnie 2–8. |
| **Postępy** | Wykresy e1RM i maks. ciężaru dla przysiadu, wyciskania i martwego ciągu, realizacja planu, tabela tygodni, historia dowolnego ćwiczenia. |
| **Zasady** | Tryby (solo / dwuseria / trójseria / antagoniści), RIR, progresja, tempo, periodyzacja, kopia danych, synchronizacja. |

Ułatwienia w trakcie treningu:

- **Podpowiedzi w polach** – szare wartości to poprzednia seria z dzisiaj albo ta sama seria z poprzedniego tygodnia.
  Przycisk **✓** w pustym wierszu przyjmuje podpowiedź jednym dotknięciem.
- **Minutnik przerwy** – ✓ uruchamia odliczanie właściwej przerwy (np. 10–15 s → B2, 2–3 min → runda 2, 2 min → blok C), z sygnałem dźwiękowym/wibracją.
- **Znacznik „Dołóż ciężar”** – gdy w ostatnim zapisanym tygodniu wszystkie serie trafiły w górny zakres powtórzeń przy celu RIR (reguła progresji z arkusza).
- **Historia ćwiczenia** – ikona zegara przy ćwiczeniu pokazuje wyniki ze wszystkich tygodni.
- Data treningu ustawia się sama przy pierwszej zapisanej serii, uwagi po treningu na dole.
- Działa offline (PWA) – na telefonie „Udostępnij → Dodaj do ekranu początkowego”.

## Uruchomienie lokalnie

```bash
npm install
```

```bash
npm run dev        # PICP
npm run dev:fit    # Fit
```

`npm run build` i `npm run build:fit` budują odpowiedni wariant do `dist/`. Skrypty `:fit` wczytują `VITE_WORKOUT_PLAN=fit` z pliku `.env.fit`; zmienna ustawiona w środowisku ma pierwszeństwo.

Testy obu planów (logika, zgodność wsteczna, API na atrapie Redisa, buildy):

```bash
npm test
```

## Deploy na Vercel

1. Wypchnij repozytorium na GitHub i w Vercelu wybierz **Add New → Project → Import** tego repozytorium.
2. Framework zostanie wykryty jako **Vite** (build `npm run build`, katalog `dist`) – nic nie trzeba zmieniać. **Deploy**.

To wystarczy: dane zapisują się w przeglądarce (localStorage). W zakładce **Zasady** jest eksport kopii (JSON / CSV) i import.

### Opcjonalnie: synchronizacja telefon ↔ komputer

Żeby mieć te same dane na kilku urządzeniach:

1. W projekcie na Vercelu: **Storage → Marketplace → Upstash (Redis) → Create / Connect**.
   Integracja sama doda zmienne `<PREFIKS>_REST_API_URL` i `<PREFIKS>_REST_API_TOKEN` (prefiks może być dowolny, np. `KV` lub domyślny `STORAGE`).
2. **Settings → Environment Variables** → dodaj `SYNC_SECRET` z dowolnym długim hasłem.
3. Zrób **Redeploy**. Obie grupy zmiennych ustaw tylko dla środowiska **Production** i włącz w projekcie dostęp do **System Environment Variables**: API synchronizuje tylko przy `VERCEL_ENV=production`, a w każdym innym przypadku, także przy braku tej zmiennej, odpowiada 501.
4. W aplikacji: **Zasady → Synchronizacja** → wpisz to samo hasło na każdym urządzeniu.

Zmiany są wysyłane automatycznie kilka sekund po wpisaniu wyniku i pobierane przy każdym otwarciu aplikacji.
Konflikty są scalane seria po serii (wygrywa nowsza zmiana), więc wpisy z dwóch urządzeń się nie nadpisują.

## Architektura

```
src/plans/<id>/index.ts  – definicja planu: ćwiczenia, przerwy, progresja, klucze danych, nazwy
src/plans/<id>/Rules.tsx – treść zakładki Zasady
src/plans/<id>/ExerciseImage – miniatura ćwiczenia albo null, gdy plan nie ma ilustracji
src/plans/types.ts       – wspólny kształt planu
src/plan.ts              – aktywny plan; reszta aplikacji importuje plan tylko stąd
src/store.ts             – zapis danych, kopie, scalanie przy synchronizacji
src/logic.ts             – e1RM, statystyki, progresja, przerwy, eksport CSV
src/sync.ts              – klient synchronizacji
src/components/          – widoki
api/sync.ts              – Vercel Function (Upstash Redis)
vite-plan.ts             – wybór planu przy budowaniu (alias #active-plan), nazwy w HTML, zasoby
public/, public-fit/     – zasoby wspólne i PICP / manifest, ikony, ilustracje i service worker Fit
```

W bundlu jest tylko jeden plan. Aplikacja nie przełącza planów w trakcie działania.

### Izolacja danych

| | PICP | Fit |
|---|---|---|
| dziennik (localStorage) | `wodyn-picp-v1` | `wodyn-fit-v1` |
| hasło synchronizacji (localStorage) | `wodyn-sync-key` | `wodyn-fit-sync-key` |
| Redis | `wodyn-picp:data` | `wodyn-fit:data` |
| oznaczenie danych i kopii | `"v": 1` | `"v": "fit-1", "plan": "fit"` |
| pliki | `wodyn-dziennik-*` | `wodyn-fit-dziennik-*` |

- Zbiór danych w Redisie wybiera serwer na podstawie własnej zmiennej `VITE_WORKOUT_PLAN`, nigdy żądanie. Błędna lub niepełna konfiguracja oznacza brak synchronizacji (501), a nie inny zbiór danych.
- Import, API i klient synchronizacji odrzucają dane drugiego planu i dane o nieprawidłowej strukturze, niczego nie nadpisując.
- Zmienne `VITE_*` trafiają do przeglądarki – nigdy nie wpisuj do nich sekretów.

### Zgodność wsteczna PICP

Kluczy, identyfikatorów dni i ćwiczeń oraz formatu `v: 1` planu PICP nie wolno zmieniać – odcięłoby to zapisane wyniki. Pilnuje tego `test/picp-compat.test.ts`: porównuje całą logikę z wynikami policzonymi kodem sprzed obsługi wielu planów (`test/fixtures/picp-golden.json`). Przy celowej zmianie planu PICP zaktualizuj wzorzec tylko w tej części, którą zmieniasz.

### Kopie zapasowe

**Zasady → Twoje dane → Kopia (JSON)** zapisuje cały dziennik. **Wczytaj kopię** pyta: *OK* zastępuje obecne dane, *Anuluj* łączy je z plikiem (wygrywa nowsza seria). Kopia działa tylko w swoim programie; starsze kopie PICP nadal się wczytują. CSV służy do analizy, nie da się go wczytać.

### Dodanie kolejnego planu

1. Dopisz identyfikator w `src/plans/ids.ts`, a dni i wersję danych w `src/plans/types.ts`. Dni i klucze nie mogą się powtarzać między planami.
2. Utwórz `src/plans/<id>/index.ts`, `Rules.tsx` i `ExerciseImage` (może eksportować `null`), a manifest i ikony umieść w `public-<id>/`.
3. Dodaj plan do `PLANS` w `vite-plan.ts` oraz w `api/sync.ts` (własny klucz Redis i oznaczenie).
4. Dodaj `.env.<id>` ze skryptami w `package.json` (i wyjątek w `.gitignore`) oraz testy na wzór `test/fit/`.

### Zmiana ćwiczeń

Zmiana planu = edycja `src/plans/<id>/index.ts`. Wyniki są przypięte do identyfikatora ćwiczenia (np. `pon-B1`):

- **ten sam identyfikator** – zmiana nazwy lub zakresów zachowuje historię pod nową nazwą (tak zrobiono z wtorkowym `wt-E`),
- **nowy identyfikator** (`id` w definicji ćwiczenia) – gdy ćwiczenie jest naprawdę inne, żeby stare wyniki nie mieszały się z nowymi. Stare ćwiczenie dopisuje się do listy `retired` planu: jego wyniki zostają w danych i w synchronizacji, są widoczne w **Postępy → Historia ćwiczenia → Archiwum** i w eksporcie CSV, ale nie liczą się do realizacji planu ani podpowiedzi progresji.

e1RM = ciężar × (1 + (powtórzenia + RIR) / 30) – orientacyjny trend, nie test 1RM (jak w arkuszu).
