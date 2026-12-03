# P22: Wynik ćwiczenia na gryfie — Plan implementacji (v3)

**Źródło:** [`plans/ux-ui-audit-2026-10-05.md`](ux-ui-audit-2026-10-05.md) — Problem 3
**BACKLOG:** [`BACKLOG.md`](../BACKLOG.md) — P22
**Status planu:** Groomed: 2026-12-02

## Decyzje po dyskusji (2026-12-02)

| Luka | Decyzja |
|------|---------|
| 1. Kto tworzy snapshot feedbacku? | **DomainService** — po `submitExercise()` wywołuje `orchestration.displayExerciseFeedback(result)` |
| 2. Model danych | **ExerciseResult w FretboardSnapshot** (Opcja B) — bez nowego interfejsu |
| 3. Gdzie generować summary? | **FretboardOrchestrationService** — generuje tekst, zapisuje w osobnym polu `FretboardSnapshot.summary` |
| 4. Czyszczenie feedbacku | **clearFretboard() wystarczy** — istniejący mechanizm usuwa snapshot z feedbackiem |
| 5. buildSnapshot() — nowy parametr | **Dodać `exerciseResult` i `summary`** do `buildSnapshot()` i `applyHighlightedNotes()` |
| 6. P13 vs P22 | **P22 na obecnej architekturze** — refaktor P13 później |
| 7. Niespójność: summary storage | **Osobne pole `summary?: string`** w `FretboardSnapshot` (nie w `ExerciseResult`) |
| 8. Niespójność: missingPositions bez note | **Tooltip: "Pozycja (pominięty)"** — bez nazwy nuty dla missing |
| 9. Niespójność: retryExercise bez parametrów | **Dodać `lastExerciseCommand?: StartExerciseCommand`** do `DomainState` |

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

### ExerciseResult (już istnieje w state.ts:45)

```typescript
interface ExerciseResult {
  correct: boolean[];
  selectedNotes: SelectedNotePosition[];
  correctCount: number;
  incorrectCount: number;
  missingCount?: number;
  missingPositions?: Array<{ string: number; fret: number }>;
}
```

### FretboardSnapshot (już istnieje w fretboard-snapshot.ts:17)

```typescript
interface FretboardSnapshot {
  readonly notes: readonly GuitarNote[];
  readonly hasActiveResult: boolean;
  readonly currentSelection: MusicSelection | null;
  readonly scaleChordState: ScaleChordState | null;
}
```

### Flow submitExercise (domain.service.ts:64)

```
DomainService.execute('submit-exercise')
  → exerciseService.submitExercise(state, validator)  → zwraca DomainState z lastExerciseResult
  → delegateExercise(result)                           → emituje stan
  → (NIE wywołuje displayExerciseFeedback)
```

## Zmiany

### 1. Rozszerzenie FretboardSnapshot o exerciseResult + summary

**Plik:** [`src/app/shared/model/fretboard-snapshot.ts`](../src/app/shared/model/fretboard-snapshot.ts)

```typescript
import { ExerciseResult } from '../../domain/state';

export interface FretboardSnapshot {
  readonly notes: readonly GuitarNote[];
  readonly hasActiveResult: boolean;
  readonly currentSelection: MusicSelection | null;
  readonly scaleChordState: ScaleChordState | null;
  readonly exerciseResult?: ExerciseResult;  // NOWE
  readonly summary?: string;                 // NOWE — osobne pole, nie w ExerciseResult
}
```

### 2. Rozszerzenie FretboardStateService.buildSnapshot()

**Plik:** [`src/app/services/fretboard-state.service.ts`](../src/app/services/fretboard-state.service.ts)

- Dodać parametry `exerciseResult?: ExerciseResult | null` i `summary?: string | null` do `buildSnapshot()`
- Dodać parametry do `applyHighlightedNotes()` i przekazać do `buildSnapshot()`
- W `hideAllNotes()` i `showAll()` przekazać `undefined`
- W `buildSnapshot()` ustawić `exerciseResult` i `summary` w zwracanym obiekcie

### 3. Nowa metoda displayExerciseFeedback() w FretboardOrchestrationService

**Plik:** [`src/app/services/fretboard-orchestration.service.ts`](../src/app/services/fretboard-orchestration.service.ts)

```typescript
displayExerciseFeedback(result: ExerciseResult): void {
  this.clearFretboard();

  const feedbackNotes: GuitarNote[] = [];

  // correct + incorrect: z selectedNotes
  result.selectedNotes.forEach((pos, i) => {
    const isCorrect = result.correct[i];
    feedbackNotes.push({
      string: pos.string,
      fret: pos.fret,
      note: pos.note,
      visible: true,
      selected: true,
      interval: isCorrect ? 'feedback-correct' : 'feedback-incorrect',
    });
  });

  // missing: z missingPositions (bez nazwy nuty)
  if (result.missingPositions) {
    result.missingPositions.forEach(pos => {
      feedbackNotes.push({
        string: pos.string,
        fret: pos.fret,
        note: '',
        visible: true,
        selected: true,
        interval: 'feedback-missing',
      });
    });
  }

  // Generuj summary
  const summary = `${result.correctCount} znalezionych, ${result.missingCount ?? 0} pominiętych, ${result.incorrectCount} błędnych`;

  // Stwórz snapshot z exerciseResult + summary
  const snapshot = this.guitarNeckService.applyHighlightedNotes(
    feedbackNotes,
    undefined,
    null,
    null,
    result,    // exerciseResult
    summary,   // summary — osobny parametr
  );
  this.guitarNeckService.setSnapshot(snapshot);
}
```

### 4. DomainService — wywołanie displayExerciseFeedback + zapisanie lastExerciseCommand

**Plik:** [`src/app/domain/domain.service.ts`](../src/app/domain/domain.service.ts)

Zmienić handler `submit-exercise` (linia 64):
```typescript
case 'submit-exercise': {
  const result = this.exerciseService.submitExercise(this.currentState(), this.exerciseValidator);
  if (result.success && result.data.lastExerciseResult) {
    this.orchestration.displayExerciseFeedback(result.data.lastExerciseResult);
  }
  return this.delegateExercise(result);
}
```

Zmienić handler `start-exercise` (linia 63) — zapisać parametry:
```typescript
case 'start-exercise': {
  const result = this.delegateExercise(this.exerciseService.startExercise(command, this.currentState()));
  if (result.success) {
    // Zapisz parametry dla retry
    this.stateSignal.set({
      ...this.currentState(),
      lastExerciseCommand: command,
    });
  }
  return result;
}
```

### 5. DomainState — dodać lastExerciseCommand

**Plik:** [`src/app/domain/state.ts`](../src/app/domain/state.ts)

```typescript
import { StartExerciseCommand } from './commands';

export interface DomainState {
  // ... existing fields
  /** Ostatnie polecenie start-exercise — do przycisku "Spróbuj ponownie". */
  lastExerciseCommand?: StartExerciseCommand;
}
```

### 6. CSS klasy dla markerów feedbacku

**Plik:** [`src/app/guitar-neck/guitar-neck.component.scss`](../src/app/guitar-neck/guitar-neck.component.scss)

| Klasa | Znaczenie | Kolor | Kształt |
|-------|-----------|-------|---------|
| `.feedback-correct` | Poprawny wybór | Zielony | Wypełnione koło z ✓ |
| `.feedback-incorrect` | Błędny wybór | Czerwony | Koło z obwódką, ✗ |
| `.feedback-missing` | Pominięty | Pomarańczowy | Przerywane koło, ○ |

### 7. Komponent gryfu — renderowanie markerów feedbacku

**Plik:** [`src/app/guitar-neck/guitar-neck.component.html`](../src/app/guitar-neck/guitar-neck.component.html)

Jeśli `note.interval` zaczyna się od `feedback-`, użyć tej klasy zamiast standardowej klasy interwału.

**Plik:** [`src/app/freatboard/freatboard.component.html`](../src/app/freatboard/freatboard.component.html)

Tooltip dla markerów feedbacku:
- `feedback-correct`: `{note} (poprawny)`
- `feedback-incorrect`: `{note} (błędny)`
- `feedback-missing`: `Pozycja (pominięty)` — bez nazwy nuty, bo missingPositions jej nie mają

### 8. Panel podsumowania nad gryfem

**Plik:** [`src/app/app-page/app-page.component.html`](../src/app/app-page/app-page.component.html)

Dodać panel (między toolboxem a gryfem) widoczny gdy `snapshot.exerciseResult` istnieje:
- Tekst: `snapshot.summary`
- Przycisk „Kontynuuj" → `clearView` + powrót do czatu
- Przycisk „Spróbuj ponownie" → `startExercise` z `domainState.lastExerciseCommand`

**Plik:** [`src/app/app-page/app-page.component.ts`](../src/app/app-page/app-page.component.ts)

```typescript
continueAfterExercise(): void {
  this.domainService.execute({ type: 'clear-view' });
}

retryExercise(): void {
  const lastCmd = this.domainService.currentState().lastExerciseCommand;
  if (lastCmd) {
    this.domainService.execute(lastCmd);
  }
}
```

**Plik:** [`src/app/app-page/app-page.component.scss`](../src/app/app-page/app-page.component.scss)

Style panelu: mały, nieinwazyjny, nad gryfem.

## Pliki do zmiany (kompletna lista)

| Plik | Zmiana |
|------|--------|
| [`src/app/shared/model/fretboard-snapshot.ts`](../src/app/shared/model/fretboard-snapshot.ts) | Dodać `exerciseResult?: ExerciseResult` i `summary?: string` do `FretboardSnapshot` |
| [`src/app/services/fretboard-state.service.ts`](../src/app/services/fretboard-state.service.ts) | Dodać `exerciseResult` i `summary` parametry do `buildSnapshot()` i `applyHighlightedNotes()` |
| [`src/app/services/fretboard-orchestration.service.ts`](../src/app/services/fretboard-orchestration.service.ts) | Nowa metoda `displayExerciseFeedback(result)` |
| [`src/app/domain/domain.service.ts`](../src/app/domain/domain.service.ts) | Po `submitExercise()` wywołać `displayExerciseFeedback()`; w `startExercise` zapisać `lastExerciseCommand` |
| [`src/app/domain/state.ts`](../src/app/domain/state.ts) | Dodać `lastExerciseCommand?: StartExerciseCommand` do `DomainState` |
| [`src/app/guitar-neck/guitar-neck.component.scss`](../src/app/guitar-neck/guitar-neck.component.scss) | Klasy CSS: `.feedback-correct`, `.feedback-incorrect`, `.feedback-missing` |
| [`src/app/guitar-neck/guitar-neck.component.html`](../src/app/guitar-neck/guitar-neck.component.html) | Renderowanie markerów feedbacku (klasa CSS z `note.interval`) |
| [`src/app/freatboard/freatboard.component.html`](../src/app/freatboard/freatboard.component.html) | Tooltip z etykietą feedbacku |
| [`src/app/app-page/app-page.component.html`](../src/app/app-page/app-page.component.html) | Panel podsumowania nad gryfem |
| [`src/app/app-page/app-page.component.ts`](../src/app/app-page/app-page.component.ts) | Metody `continueAfterExercise()`, `retryExercise()` |
| [`src/app/app-page/app-page.component.scss`](../src/app/app-page/app-page.component.scss) | Style panelu podsumowania |

### Nowe pliki (Playwright E2E)

| Plik | Zmiana |
|------|--------|
| `playwright.config.ts` | Nowa konfiguracja Playwright dla Angular (port 4200) |
| `e2e/exercise-feedback.spec.ts` | Testy E2E dla feedbacku ćwiczenia |

## Kolejność implementacji

1. Rozszerzyć `FretboardSnapshot` o `exerciseResult` + `summary`
2. Rozszerzyć `FretboardStateService.buildSnapshot()` o nowe parametry
3. Dodać `lastExerciseCommand` do `DomainState`
4. Dodać `displayExerciseFeedback()` w `FretboardOrchestrationService`
5. Zmodyfikować `DomainService` — wywołać `displayExerciseFeedback` po `submitExercise`; zapisać `lastExerciseCommand` w `startExercise`
6. Dodać CSS klasy dla markerów feedbacku
7. Zaktualizować komponent gryfu — renderowanie markerów feedbacku
8. Dodać panel podsumowania nad gryfem
9. **Skonfigurować Playwright** — `npm install -D @playwright/test`, `playwright.config.ts`
10. **Napisać testy E2E** — `e2e/exercise-feedback.spec.ts`
11. Testy jednostkowe (istniejące Vitest)

## Zależności

- **Blokowane przez:** P12 (FretboardSnapshot) — już wdrożone ✅
- **Blokuje:** —
- **Uwaga:** P13 (refaktor FretboardOrchestrationService) — P22 implementuje na obecnej architekturze, P13 później

## Testy

### Testy jednostkowe (Vitest)

- `ExerciseService.submitExercise()` — `DomainState.lastExerciseResult` zawiera poprawne dane
- `FretboardOrchestrationService.displayExerciseFeedback()` — snapshot zawiera `exerciseResult` i `summary` z poprawnymi markerami
- `DomainService.execute('submit-exercise')` — wywołuje `displayExerciseFeedback`
- `DomainService.execute('start-exercise')` — zapisuje `lastExerciseCommand`

### Testy E2E (Playwright)

**Scenariusz 1: Feedback po submisie ćwiczenia**
1. Otwórz `/app`
2. Wywołaj `start-exercise` przez AI lub bezpośrednio (np. przez `localStorage` + `domainService`)
3. Kliknij kilka nut na gryfie
4. Kliknij „Sprawdź"
5. Asercje:
   - Zielone markery dla poprawnych wyborów
   - Czerwone markery dla błędnych
   - Pomarańczowe markery dla pominiętych
   - Panel podsumowania z poprawnymi liczbami

**Scenariusz 2: Przycisk „Kontynuuj"**
1. Po submisie (jak Scenariusz 1)
2. Kliknij „Kontynuuj"
3. Asercje:
   - Feedback znika z gryfu
   - Panel podsumowania znika
   - Powrót do widoku czatu

**Scenariusz 3: Przycisk „Spróbuj ponownie"**
1. Po submisie (jak Scenariusz 1)
2. Kliknij „Spróbuj ponownie"
3. Asercje:
   - Feedback znika
   - Ćwiczenie restartuje się z tymi samymi parametrami
   - Gryf pokazuje reference intervals (jeśli były)

## MVP

- Po submisie ćwiczenia gryf pokazuje kolorowe markery feedbacku
- Panel podsumowania pokazuje liczby i przyciski akcji
- `npm run build` succeeds
- `npm test` succeeds
- Playwright E2E testy przechodzą

## Done when

- `exerciseResult` i `summary` są częścią `FretboardSnapshot` po submisie
- Poprawne wybory są zielone, błędne czerwone, pominięte pomarańczowe
- Panel podsumowania jest widoczny nad gryfem
- „Kontynuuj" czyści feedback i wraca do czatu
- „Spróbuj ponownie" restartuje ćwiczenie
- Playwright E2E testy przechodzą
- Wszystkie testy jednostkowe przechodzą