# Wynik ćwiczenia na gryfie — Plan implementacji

**Źródło:** [`plans/ux-ui-audit-2026-10-05.md`](ux-ui-audit-2026-10-05.md) — Problem 3
**BACKLOG:** [`BACKLOG.md`](../BACKLOG.md) — P22

## Problem

Po kliknięciu „Sprawdź" odpowiedź podaje trafienia i brakujące pozycje wyłącznie jako tekst w czacie. Gryf wraca do widoku bez wyraźnego oznaczenia poprawnych i pominiętych nut. Użytkownik musi pamiętać wynik słowny i sam mapować go z powrotem na gryf.

## Cel

Po submisie ćwiczenia gryf pokazuje:
- **Poprawne wybory** — zielony marker (✓)
- **Pominięte oczekiwane nuty** — pomarańczowy marker (○)
- **Błędne kliknięcia** — czerwony marker (✗)
- **Zwięzłe podsumowanie** — np. „7 znalezionych, 5 pominiętych, 1 błędny"
- **Następny krok** — przycisk „Kontynuuj" / „Spróbuj ponownie"

Dłuższe wyjaśnienie pozostaje w czacie.

## Stan obecny

`ExerciseService.submitExercise()` zwraca `ExerciseResult` z polami:
- `correct`: `Array<{ note: string; string: number; fret: number }>`
- `incorrect`: `Array<{ note: string; string: number; fret: number }>`
- `missing`: `Array<{ note: string; string: number; fret: number }>`
- `summary`: `string` (tekst dla czatu)
- `correctCount` / `incorrectCount` / `missingCount`

Te dane są już dostępne — brakuje tylko wizualnego zastosowania na gryfie.

## Zmiany

### 1. Rozszerzenie `FretboardSnapshot` o wynik ćwiczenia

Dodać opcjonalne pole `exerciseFeedback` do `FretboardSnapshot`:

```typescript
interface ExerciseFeedback {
  correct: Array<{ string: number; fret: number }>;
  incorrect: Array<{ string: number; fret: number }>;
  missing: Array<{ string: number; fret: number }>;
  summary: string;
  correctCount: number;
  incorrectCount: number;
  missingCount: number;
}
```

### 2. Nowe CSS klasy dla markerów feedbacku

| Klasa | Znaczenie | Kolor | Kształt |
|-------|-----------|-------|---------|
| `.feedback-correct` | Poprawny wybór | Zielony | Wypełnione koło z ✓ |
| `.feedback-incorrect` | Błędny wybór | Czerwony | Koło z obwódką, ✗ |
| `.feedback-missing` | Pominięty | Pomarańczowy | Przerywane koło, ○ |

### 3. `ExerciseService.submitExercise()` — nowy snapshot z feedbackiem

Po wywołaniu `submitExercise()`, zamiast tylko zwracać tekst, serwis:
1. Oblicza `ExerciseResult` (już robi)
2. Tworzy nowy `FretboardSnapshot` z polami:
   - `visibleNotes` — nuty z `correct` + `incorrect` + `missing`
   - `exerciseFeedback` — dane feedbacku
3. Emituje snapshot przez `FretboardStateService`

### 4. `FretboardOrchestrationService` — nowa metoda `displayExerciseFeedback()`

Nowa metoda, która przyjmuje `ExerciseResult` i produkuje `FretboardSnapshot` z odpowiednimi markerami.

### 5. Komponent gryfu — renderowanie feedbacku

W `guitar-neck.component.html` / `freatboard.component.html`:
- Jeśli `snapshot.exerciseFeedback` istnieje, markery używają klas `.feedback-*`
- Tooltip pokazuje: „E4 (poprawny)" / „G# (błędny)" / „A (pominięty)"

### 6. Panel podsumowania nad gryfem

Dodać mały panel (między toolboxem a gryfem) z:
- `exerciseFeedback.summary`
- Przycisk „Kontynuuj" → `clearView` + powrót do czatu
- Przycisk „Spróbuj ponownie" → ponowne `startExercise` z tymi samymi parametrami

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/app/shared/model/fretboard-snapshot.ts` | Dodać `ExerciseFeedback` interface + opcjonalne pole w `FretboardSnapshot` |
| `src/app/domain/exercise.service.ts` | Po `submitExercise()` — tworzyć snapshot z feedbackiem zamiast tylko tekstu |
| `src/app/domain/state.ts` | Dodać `ExerciseFeedback` do `DomainState` (opcjonalnie) |
| `src/app/services/fretboard-orchestration.service.ts` | Nowa metoda `displayExerciseFeedback(result: ExerciseResult)` |
| `src/app/services/fretboard-state.service.ts` | Przyjąć snapshot z `exerciseFeedback` |
| `src/app/guitar-neck/guitar-neck.component.html` | Renderowanie markerów feedbacku (klasy CSS) |
| `src/app/guitar-neck/guitar-neck.component.scss` | Style dla `.feedback-correct`, `.feedback-incorrect`, `.feedback-missing` |
| `src/app/freatboard/freatboard.component.html` | Tooltip z etykietą feedbacku |
| `src/app/app-page/app-page.component.html` | Panel podsumowania nad gryfem |
| `src/app/app-page/app-page.component.ts` | Obsługa przycisków „Kontynuuj" / „Spróbuj ponownie" |
| `src/app/app-page/app-page.component.scss` | Style panelu podsumowania |

## Kolejność implementacji

1. Rozszerzyć `FretboardSnapshot` o `ExerciseFeedback`
2. Dodać CSS klasy dla markerów feedbacku
3. Dodać `displayExerciseFeedback()` w `FretboardOrchestrationService`
4. Zmodyfikować `ExerciseService.submitExercise()` — produkować snapshot
5. Zaktualizować komponent gryfu — renderowanie markerów feedbacku
6. Dodać panel podsumowania nad gryfem
7. Testy: `exercise.service.spec.ts`, `fretboard-orchestration.service.spec.ts`

## Zależności

- **Blokowane przez:** P12 (FretboardSnapshot) — już wdrożone ✅
- **Blokuje:** —

## Testy

- `ExerciseService.submitExercise()` — snapshot zawiera `exerciseFeedback`
- `FretboardOrchestrationService.displayExerciseFeedback()` — poprawne markery
- Wizualnie: poprawne/błędne/pominięte mają różne kolory i kształty
- Panel podsumowania pokazuje poprawne liczby

## MVP

- Po submisie ćwiczenia gryf pokazuje kolorowe markery feedbacku
- Panel podsumowania pokazuje liczby i przyciski akcji
- `npm run build` succeeds
- `npm test` succeeds

## Done when

- `exerciseFeedback` jest częścią `FretboardSnapshot` po submisie
- Poprawne wybory są zielone, błędne czerwone, pominięte pomarańczowe
- Panel podsumowania jest widoczny nad gryfem
- „Kontynuuj" czyści feedback i wraca do czatu
- „Spróbuj ponownie" restartuje ćwiczenie
- Wszystkie testy przechodzą