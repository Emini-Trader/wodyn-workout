/**
 * Ilustracje poglądowe: identyfikator ćwiczenia → opis alternatywny. Plik to public-fit/exercises/<id>.webp (720 × 540).
 * Lista plików jest też w public-fit/sw.js – po zmianie obrazu podbij tam wersję cache.
 */
export const EXERCISE_IMAGES: Record<string, string> = {
  'fit-a-A': 'Kobieta w wykroku: przednia noga ugięta, tylne kolano nisko nad podłogą, tułów wyprostowany.',
  'fit-a-B': 'Kobieta z łopatkami opartymi o ławkę i obciążeniem na biodrach, biodra uniesione na wysokość kolan.',
  'fit-a-C1': 'Kobieta siedzi na maszynie z oparciem, uda pod wałkiem, nogi ugięte w dół.',
  'fit-a-C2': 'Kobieta siedzi z klatką opartą o podparcie maszyny i przyciąga uchwyty, łokcie z tyłu.',
  'fit-a-D1': 'Kobieta siedzi na maszynie z kolanami rozsuniętymi na boki, poduszki po zewnętrznej stronie ud.',
  'fit-a-D2': 'Kobieta siedzi oparta o maszynę i wypycha uchwyty przed siebie na wysokości klatki piersiowej.',
  'fit-a-E1': 'Kobieta stoi przy wyciągu i prostuje ramiona w dół, trzymając linę, łokcie przy tułowiu.',
  'fit-a-E2': 'Kobieta leży na macie z głową na podłożu, jedna noga ugięta w górze, druga wyprostowana nisko.',
  'fit-b-A': 'Kobieta leży oparta na suwnicy, stopy na platformie, kolana ugięte.',
  'fit-b-B': 'Kobieta z tułowiem opartym na podpórce maszyny wypycha jedną nogę w tył.',
  'fit-b-C1': 'Kobieta siedzi na maszynie z kolanami złączonymi, poduszki po wewnętrznej stronie ud.',
  'fit-b-C2': 'Kobieta siedzi z klatką opartą o podparcie i trzyma pionowe uchwyty, dłonie skierowane do siebie.',
  'fit-b-D1': 'Kobieta siedzi oparta na maszynie z wyprostowanymi nogami, wałek na wysokości kostek.',
  'fit-b-D2': 'Kobieta siedzi na maszynie do rotacji tułowia i trzyma uchwyty po obu stronach podparcia.',
  'fit-b-E1': 'Kobieta siedzi oparta na ławce i ugina ramiona z hantlami, łokcie przy tułowiu.',
  'fit-b-E2': 'Kobieta leży na macie z głową na podłożu, jedna noga ugięta, druga wysunięta piętą do przodu.',
}

export const imageSrc = (exId: string) => `/exercises/${exId}.webp`
