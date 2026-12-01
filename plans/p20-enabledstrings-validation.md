# P20: enabledStrings — brak walidacji w selectNote i UI

**Źródło:** [`BACKLOG.md`](../BACKLOG.md:401)

## Zmiany

### 1. `src/app/domain/exercise.service.ts` — walidacja w `selectNote()`

W funkcji `selectNote()` (linia 132), po walidacji pozycji, dodać check `enabledStrings`:

```typescript
selectNote(
  command: SelectNoteCommand,
  currentState: DomainState,
): DomainResult<DomainState> {
  const { note, string, fret } = command;

  const err = DomainValidator.validateExerciseActive(currentState)
    ?? DomainValidator.validatePosition(string, fret);
  if (err) return err;

  // NEW: Check if the string is enabled
  if (!currentState.enabledStrings[string - 1]) {
    return {
      success: false,
      error: DomainError.INVALID_POSITION,
      message: `String ${string} is disabled.`,
    };
  }

  // ... rest of the function unchanged
```

Import `DomainError` jeśli jeszcze nie jest zaimportowany (sprawdzić na górze pliku).

### 2. `src/app/freatboard/freatboard.component.ts` — walidacja w `isPhysicalPositionInRange()`

W funkcji `isPhysicalPositionInRange()` (linia 79), dodać check `enabledStrings`:

```typescript
protected isPhysicalPositionInRange(stringIndex: number, fret: number): boolean {
  if (stringIndex < 0 || stringIndex > 5) return false;
  if (fret < 0 || fret > 24) return false;
  // NEW: Check if the string is enabled
  if (!this.activeStrings[stringIndex]) return false;
  return fret >= this.fretRange.min && fret <= this.fretRange.max;
}
```

### 3. `src/app/chat/tools/domain-tools.ts` — precyzyjne opisy w schematach Zod

W `setViewSchema` (linia 48), zmienić opis `enabledStrings` z:
```
"Opcjonalnie które struny są aktywne (6 elementów)"
```
na:
```
"Opcjonalnie które struny są aktywne (6 elementów). Indeksy: 0=struna 1 (cienkie E), 1=struna 2 (B), 2=struna 3 (G), 3=struna 4 (D), 4=struna 5 (A), 5=struna 6 (grube E)"
```

W `startExerciseSchema` (linia 81), zmienić opis `enabledStrings` z:
```
"Opcjonalnie które struny mają być aktywne"
```
na:
```
"Opcjonalnie które struny mają być aktywne (6 elementów). Indeksy: 0=struna 1 (cienkie E), 1=struna 2 (B), 2=struna 3 (G), 3=struna 4 (D), 4=struna 5 (A), 5=struna 6 (grube E)"
```

## Kolejność implementacji

1. `exercise.service.ts` — dodać walidację `enabledStrings` w `selectNote()`
2. `freatboard.component.ts` — dodać check w `isPhysicalPositionInRange()`
3. `domain-tools.ts` — poprawić opisy Zod
4. `npm test` — verify

## Done when

- `selectNote()` zwraca błąd `INVALID_POSITION` gdy string jest wyłączony
- `isPhysicalPositionInRange()` zwraca `false` dla wyłączonych strun
- Opisy `enabledStrings` w Zod schematach wyjaśniają mapowanie indeksów
- `npm test` succeeds