# Wdrożenie dwóch programów

Oba projekty Vercel korzystają z tego samego repozytorium i brancha `main`. Obecny projekt (PICP) **nie wymaga żadnej nowej zmiennej**.

## 1. Przed merge – ochrona istniejącego dziennika

- [ ] W działającej aplikacji PICP, na **każdym** używanym urządzeniu: Zasady → Twoje dane → **Kopia (JSON)**.
- [ ] Otwórz plik: ma zaczynać się od `"v": 1` i zawierać ostatni trening. Zapisz go poza telefonem.
- [ ] Jeśli używasz synchronizacji: status „✓ Zsynchronizowano” na każdym urządzeniu.
- [ ] W projekcie PICP nie ma zmiennej `VITE_WORKOUT_PLAN` (albo ma wartość `picp`).
- [ ] Zmienne bazy (`*_REST_API_URL`, `*_REST_API_TOKEN`) i `SYNC_SECRET` mają w projekcie PICP zakres tylko **Production**.
- [ ] **Wymagane, jeśli używasz synchronizacji:** Settings → Environment Variables → włączony dostęp do **System Environment Variables**. API synchronizuje wyłącznie przy `VERCEL_ENV=production`; gdy produkcja nie dostaje tej zmiennej, odpowiada 501. Ustawienie włącz przed merge – działa dopiero od następnego wdrożenia.

## 2. Po merge – kontrola PICP

- [ ] Aplikacja pod dotychczasowym adresem pokazuje wszystkie tygodnie, uwagi i Archiwum.
- [ ] Nowa kopia JSON zawiera te same wyniki co kopia sprzed wdrożenia.
- [ ] Synchronizacja kończy się statusem „✓ Zsynchronizowano”.
- [ ] Jeśli widzisz „Synchronizacja nie jest skonfigurowana na serwerze”: włącz System Environment Variables i zrób Redeploy. Wyniki są w tym czasie bezpieczne w przeglądarce i wyślą się po naprawie. Nie dodawaj `VERCEL_ENV` ręcznie.
- [ ] Jeśli widzisz „Dane w chmurze są nieprawidłowe” lub „…innego programu”: niczego nie czyść, zrób kopię JSON na urządzeniu i sprawdź zawartość klucza w Upstash. Aplikacja celowo nie nadpisuje takich danych.

## 3. Nowy projekt Fit

Zakładaj go **dopiero po merge**: wcześniejszy `main` nie zna `VITE_WORKOUT_PLAN` i zbudowałby PICP.

1. Vercel → **Add New → Project** → to samo repozytorium, nowa nazwa, np. `wodyn-workout-fit`. Framework Vite, branch produkcyjny `main`.
2. Przed pierwszym **Deploy** dodaj `VITE_WORKOUT_PLAN` = `fit` dla Production, Preview i Development. Zmienna działa przy budowaniu i w API, więc po każdej jej zmianie potrzebny jest Redeploy.
3. Otwórz nowy adres. Tytuł ma brzmieć „Wodyn Workout Fit – dziennik”, a zakładki dni „Trening A” i „Trening B”. Jeśli widzisz PON / WT / CZW, zmienna nie zadziałała – popraw ją, zanim zaczniesz zapisywać wyniki.
4. Na telefonie: Udostępnij → Dodaj do ekranu początkowego. Ikona „Wodyn Fit” jest zielona.

Synchronizacja jest opcjonalna, bez niej wyniki zostają w przeglądarce:

1. Utwórz **nową** bazę Upstash (sprawdź limity i koszt planu) i podłącz ją tylko do projektu Fit, tylko dla Production. Nie podłączaj bazy PICP.
2. Dodaj `SYNC_SECRET` (Production) – inne hasło niż w PICP. Sekretów nigdy nie wpisuj do zmiennych `VITE_*`.
3. Sprawdź, że System Environment Variables są włączone (jak w kroku 1).
4. Redeploy, a potem Zasady → Synchronizacja → hasło na każdym urządzeniu.

## Preview

Każdy push buduje Preview w obu projektach. Build nie łączy się z bazą, a API odpowiada 501 zawsze, gdy `VERCEL_ENV` nie jest dokładnie `production` (także przy braku zmiennej), zanim użyje bazy. Żeby to sprawdzić, otwórz na Preview `/api/sync`: ma zwrócić `{"error":"not_configured"}`. Starsze Preview, zbudowane przed tą zmianą, nie mają tej blokady – nie wpisuj w nich hasła synchronizacji.

## Rollback

Dane nie są migrowane, więc cofnięcie wersji niczego w nich nie zmienia: poprzedni kod czyta ten sam klucz i ten sam format `v: 1`.

1. Problem w jednym programie: Vercel → projekt → Deployments → poprzedni deployment → **Instant Rollback**. Drugi projekt działa dalej.
2. Cofnięcie w repozytorium: `git revert -m 1 <commit merge>`. **Najpierw wstrzymaj automatyczne wdrożenia projektu Fit** – kod sprzed tej zmiany nie zna planu Fit i pod adresem Fit pojawiłby się PICP. Wyniki Fit zostałyby w `wodyn-fit-v1` i wróciły po ponownym wdrożeniu.
3. Gdyby brakowało wyników: niczego nie czyść, wczytaj kopię JSON z kroku 1 i wybierz *Anuluj* (połącz).
