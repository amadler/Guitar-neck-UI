# Plan: Fix `enabledStrings` Bugs

## Background

The E2E test report (`plans/ai-teacher-e2e-report.md`) identified two related bugs in the `enabledStrings` mechanism:

1. **String index mapping error** — The AI agent declared a restriction to the A string (string 5), but the E string (string 6) was displayed instead.
2. **No validation of `enabledStrings` in `selectNote`** — Notes on disabled strings could still be selected via the domain API.

## Root Cause Analysis

### Bug 1: Domain validation gap in `ExerciseService.selectNote`

**File**: [`src/app/domain/exercise.service.ts`](src/app/domain/exercise.service.ts:132)

The `selectNote()` method validates:
- That an exercise is active (`validateExerciseActive`)
- That the position is valid (`validatePosition` — string 1-6, fret 0-24)

But it does **NOT** check whether the target string is enabled in `currentState.enabledStrings`. This means any `select-note` command targeting a disabled string is accepted by the domain.

**Evidence from console logs** (`.playwright-mcp/console-2026-10-05T17-53-39-902Z.log`):
- Lines 49-60: `select-note` commands were logged for strings 1-6 even though only string 6 (low E) was visually active.
- The domain accepted all of them without error.

### Bug 2: UI rendering gap in `FreatboardComponent.isPhysicalPositionInRange`

**File**: [`src/app/freatboard/freatboard.component.ts`](src/app/freatboard/freatboard.component.ts:79)

In exercise mode, the template uses `isPhysicalPositionInRange()` to determine if a position should render as a clickable button:

```typescript
protected isPhysicalPositionInRange(stringIndex: number, fret: number): boolean {
  if (stringIndex < 0 || stringIndex > 5) return false;
  if (fret < 0 || fret > 24) return false;
  return fret >= this.fretRange.min && fret <= this.fretRange.max;
}
```

This checks string index range and fret range, but does **NOT** check `enabledStrings[stringIndex]`. As a result, notes on disabled strings are rendered as clickable buttons in exercise mode.

Compare with `isNoteOnFret()` in [`FretboardNoteQueryService`](src/app/services/fretboard-note-query.service.ts:22) which DOES check `enabledStrings`:

```typescript
isNoteOnFret(stringIndex: number, fret: number): boolean {
  if (stringIndex >= 0 && !this.domainService.currentState().enabledStrings[stringIndex]) {
    return false;
  }
  // ...
}
```

### Bug 3: Unclear AI tool descriptions for `enabledStrings`

**File**: [`src/app/chat/tools/domain-tools.ts`](src/app/chat/tools/domain-tools.ts:48)

The Zod schema descriptions for `enabledStrings` don't explain the mapping between array indices and guitar string numbers:

```typescript
enabledStrings: z.array(z.boolean()).length(6).optional()
  .describe("Opcjonalnie które struny są aktywne (6 elementów)"),
```

The `neckConfig.stringNotes` array is `["E", "B", "G", "D", "A", "E"]` where:
- Index 0 = string 1 (high E)
- Index 1 = string 2 (B)
- Index 2 = string 3 (G)
- Index 3 = string 4 (D)
- Index 4 = string 5 (A)
- Index 5 = string 6 (low E)

The agent likely confused "string 5 (A)" with array index 5 (which is actually string 6 / low E), causing a 1-off error.

## Fix Plan

### Fix 1: Add `enabledStrings` validation in `ExerciseService.selectNote`

**File**: `src/app/domain/exercise.service.ts`

**Change**: In the `selectNote()` method, after validating the position, add a check that the target string is enabled in `currentState.enabledStrings`.

```typescript
// After validatePosition check, add:
const stringIndex = string - 1; // convert 1-based to 0-based
if (!currentState.enabledStrings[stringIndex]) {
  return {
    success: false,
    error: DomainError.INVALID_POSITION,
    message: `String ${string} is disabled. Only enabled strings can be selected.`,
  };
}
```

**Note**: This requires adding `INVALID_POSITION` or a new error type. `INVALID_POSITION` already exists in `DomainError` enum and is used by `validatePosition`, so it's appropriate.

### Fix 2: Add `enabledStrings` check in `FreatboardComponent.isPhysicalPositionInRange`

**File**: `src/app/freatboard/freatboard.component.ts`

**Change**: Add an `enabledStrings` check to `isPhysicalPositionInRange()`:

```typescript
protected isPhysicalPositionInRange(stringIndex: number, fret: number): boolean {
  if (stringIndex < 0 || stringIndex > 5) return false;
  if (fret < 0 || fret > 24) return false;
  if (!this.domainService.currentState().enabledStrings[stringIndex]) return false;
  return fret >= this.fretRange.min && fret <= this.fretRange.max;
}
```

### Fix 3: Update AI tool descriptions for `enabledStrings`

**File**: `src/app/chat/tools/domain-tools.ts`

**Changes**:

1. In `setViewSchema` (line 48), update the description:
```typescript
enabledStrings: z.array(z.boolean()).length(6).optional().describe(
  "Które struny są aktywne (6 elementów). " +
  "Indeksy: 0=struna 1 (cienkie E), 1=struna 2 (B), 2=struna 3 (G), " +
  "3=struna 4 (D), 4=struna 5 (A), 5=struna 6 (grube E). " +
  "true = struna aktywna, false = wyłączona."
),
```

2. In `startExerciseSchema` (line 81), update the description similarly:
```typescript
enabledStrings: z.array(z.boolean()).length(6).optional().describe(
  "Które struny mają być aktywne w ćwiczeniu (6 elementów). " +
  "Indeksy: 0=struna 1 (cienkie E), 1=struna 2 (B), 2=struna 3 (G), " +
  "3=struna 4 (D), 4=struna 5 (A), 5=struna 6 (grube E). " +
  "true = struna aktywna, false = wyłączona."
),
```

### Investigation: Verify string index mapping in agent behavior

The agent's system prompt or lesson context may need updating to clarify string numbering. This is a separate concern from the code fixes above. The tool description fix (Fix 3) should help, but we should also:

1. Check if the lesson markdown files (`lessons/interwały.md`, `src/assets/lessons/interwaly.md`) reference string numbers that could confuse the agent.
2. Consider adding a note in the agent's system prompt about the 0-based vs 1-based string index mapping.

## Test Plan

### Unit Tests

1. **`ExerciseService.selectNote` with disabled string** — Test that `selectNote` returns an error when the target string is disabled in `currentState.enabledStrings`.
   - File: `src/app/domain/domain.service.spec.ts` or `src/app/domain/exercise.service.spec.ts` (if it exists)

2. **`FreatboardComponent.isPhysicalPositionInRange` with disabled string** — Test that `isPhysicalPositionInRange` returns `false` when the string is disabled.
   - File: `src/app/freatboard/freatboard.component.spec.ts`

### E2E Test

3. **Exercise mode with disabled strings** — Verify that clicking a note on a disabled string during an exercise does not select it.
   - This would be a Playwright E2E test.

## Execution Order

1. Fix 1 (domain validation) — most critical, prevents invalid state
2. Fix 2 (UI rendering) — prevents visual confusion
3. Fix 3 (tool descriptions) — prevents agent errors
4. Write/update tests
5. Investigation (agent behavior) — separate concern

## Mermaid Diagram: Data Flow

```mermaid
flowchart TD
    Agent["AI Agent"] -->|start-exercise with enabledStrings| DomainService
    Agent -->|select-note string=5| DomainService
    
    DomainService["DomainService.execute"] --> ExerciseService
    
    subgraph Domain["Domain Layer"]
        ExerciseService["ExerciseService.selectNote"]
        ExerciseService -->|"BUG: no enabledStrings check"| State["DomainState.selectedNotes"]
        ExerciseService -->|"FIX: validate enabledStrings[string-1]"| Reject["Return error"]
    end
    
    subgraph UI["UI Layer"]
        Template["freatboard.component.html"]
        Template -->|exercise mode| isPhysical["isPhysicalPositionInRange"]
        isPhysical -->|"BUG: no enabledStrings check"| Render["Render clickable button"]
        isPhysical -->|"FIX: check enabledStrings[stringIndex]"| Hide["Hide button"]
    end
    
    UserClick["User/Bot clicks note"] --> Template
    Template -->|click event| Fretboard["fretNoteClicked"]
    Fretboard -->|select-note command| DomainService