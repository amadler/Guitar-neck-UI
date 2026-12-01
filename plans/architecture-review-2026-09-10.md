# Architecture Review — Guitar Neck UI

**Generated:** 2026-09-10  
**Vocabulary:** `/codebase-design` (module, interface, depth, seam, adapter, leverage, locality)  
**Domain language:** `docs/glossary.md`

---

## Summary

This review identifies **5 deepening candidates** — modules whose interface is nearly as complex as their implementation, or whose current shape creates friction across the codebase. Each candidate is analysed using the **deletion test**: would deleting the module concentrate complexity, or just move it?

| # | Candidate | Strength |
|---|-----------|----------|
| 1 | FretboardStateService — Mutable state leak | **Strong** |
| 2 | FretboardOrchestrationService — Pipeline with no seam | **Strong** |
| 3 | PatternBuilderService — Duplicated pattern resolution | Worth exploring |
| 4 | DomainService — Growing command handler surface | Worth exploring |
| 5 | FretboardDisplayService — Derived state from two sources | Speculative |

---

## Candidate 1: FretboardStateService — Mutable state leak

**Recommendation:** Strong

### Files involved
- [`src/app/services/fretboard-state.service.ts`](src/app/services/fretboard-state.service.ts)
- [`src/app/shared/model/guitarNote.ts`](src/app/shared/model/guitarNote.ts)
- [`src/app/services/fretboard-orchestration.service.ts`](src/app/services/fretboard-orchestration.service.ts)
- [`src/app/services/fretboard-display.service.ts`](src/app/services/fretboard-display.service.ts)

### Problem
Despite ADR 0005 mandating immutable state, `FretboardStateService` still holds a mutable `GuitarNote[]` array. Methods like `applyHighlightedNotes()`, `hideAllNotes()`, and `clearSelection()` mutate `note.visible`, `note.selected`, and `note.interval` **in-place**. The `GuitarNote` class itself has public mutable fields with no encapsulation.

**Deletion test:** If you deleted `FretboardStateService`, the complexity would *not* concentrate — it would scatter into `FretboardOrchestrationService` (which would need its own note state) and `FretboardDisplayService` (which would need its own derived state cache). The module is **shallow**: its interface (6 public methods) is nearly as complex as its implementation.

### Solution
Replace the mutable `GuitarNote[]` with an **immutable snapshot** pattern. Create a `FretboardSnapshot` value object that captures the complete rendering state (which notes are visible, selected, their intervals) at a point in time. `FretboardStateService` becomes a snapshot store — `currentSnapshot: signal<FretboardSnapshot>` — updated atomically. `GuitarNote` becomes an immutable data class (or interface). The orchestration pipeline produces a new snapshot instead of mutating existing objects.

### Before/After

**Before — Mutable in-place:**
```mermaid
flowchart LR
    DS[DomainService] --> OS[FretboardOrchestrationService]
    OS --> TS[TonalFacadeService]
    OS --> NS[FretboardNotePositionService]
    OS --> SS[FretboardStateService]
    OS --> MS[MarkerRoleService]
    SS --> N1[GuitarNote[] mutable]
    SS -.->|mutates .visible .selected .interval| N1
    DS --> PB[PatternBuilderService]
    PB -.->|mutates currentSelection signal| SS
    FDS[FretboardDisplayService] -.->|reads mutable notes at change-detection time| SS
```

**After — Immutable snapshot:**
```mermaid
flowchart LR
    DS[DomainService] --> OS[FretboardOrchestrationService]
    OS --> TS[TonalFacadeService]
    OS --> NS[FretboardNotePositionService]
    OS --> MS[MarkerRoleService]
    OS -->|produces| SNAPSHOT[FretboardSnapshot]
    SNAPSHOT --> SS[FretboardStateService.snapshot signal]
    DS --> PB[PatternBuilderService]
    PB -->|produces| SEL[MusicSelection]
    SEL --> SS
    FDS[FretboardDisplayService] -->|reads snapshot| SS
```

### Benefits
- **Locality:** All rendering state for a given user action is captured in one immutable value. No need to trace which method mutated which field.
- **Leverage:** A single `FretboardSnapshot` type replaces 6 mutation methods. Tests can assert on snapshot equality rather than checking individual note properties.
- **Testability:** `FretboardDisplayService` can be tested with a snapshot fixture instead of requiring a fully-initialized `FretboardStateService` with side effects.
- **AI-navigability:** A new developer can understand "what state does the fretboard render from?" by looking at one type, not three mutable arrays.

---

## Candidate 2: FretboardOrchestrationService — Pipeline with no seam

**Recommendation:** Strong

### Files involved
- [`src/app/services/fretboard-orchestration.service.ts`](src/app/services/fretboard-orchestration.service.ts)
- [`src/app/domain/domain.service.ts`](src/app/domain/domain.service.ts)
- [`src/app/services/fretboard-display.service.ts`](src/app/services/fretboard-display.service.ts)

### Problem
`FretboardOrchestrationService` is a 148-line module whose 5 public `display*()` methods are each a fixed pipeline of 4-5 service calls. The interface (`displayScale()`, `displayChord()`, `displayCustomPattern()`, `displayPositions()`, `displayScaleWithChord()`) is nearly as complex as the implementation — each method is a unique composition of the same underlying steps.

**Deletion test:** Deleting this module would force `DomainService` to call `TonalFacadeService`, `FretboardNotePositionService`, `FretboardStateService`, and `MarkerRoleService` directly — the complexity would just *move* into `DomainService`, not concentrate. The module is **shallow**.

There is also no **seam** for testing the pipeline in isolation. Tests must mock all 4 injected services, making them brittle and coupled to the implementation.

### Solution
Introduce a **pipeline abstraction** that separates the "what to display" from the "how to display it". Define a `DisplayIntent` value object that captures the musical concept (pattern + root + optional compare target) and a `FretboardRenderer` interface that turns an intent into a `FretboardSnapshot`. The orchestration service becomes a thin coordinator that selects the right renderer. This creates a **seam** at the renderer boundary — tests can provide a fake renderer and assert on the snapshot.

### Before/After

**Before — Fixed pipeline per method:**
```mermaid
flowchart LR
    subgraph displayScale
        TS1[TonalFacade] --> NS1[NotePositionService]
        NS1 --> SS1[FretboardStateService.applyHighlightedNotes]
        SS1 --> MS1[MarkerRoleService.markIntervals]
    end
    subgraph displayChord
        TS2[TonalFacade] --> NS2[NotePositionService]
        NS2 --> SS2[FretboardStateService.applyHighlightedNotes]
        SS2 --> MS2[MarkerRoleService.markIntervals]
    end
    subgraph displayScaleWithChord
        TS3[TonalFacade] --> NS3[NotePositionService]
        NS3 --> SS3[FretboardStateService.applyHighlightedNotes]
        SS3 --> MS3[MarkerRoleService.computeRoles]
    end
```

**After — Intent + Renderer seam:**
```mermaid
flowchart LR
    DS[DomainService] --> INTENT[DisplayIntent]
    INTENT --> ORCH[FretboardOrchestrationService]
    ORCH --> RENDERER[FretboardRenderer interface]
    RENDERER -->|produces| SNAPSHOT[FretboardSnapshot]
    subgraph implementations
        R1[ScaleRenderer]
        R2[ChordRenderer]
        R3[ScaleChordRenderer]
        R4[PositionRenderer]
    end
    RENDERER --> R1 & R2 & R3 & R4
```

### Benefits
- **Seam:** The `FretboardRenderer` interface creates a test seam. Tests can provide a fake renderer and verify the orchestration logic without mocking 4 services.
- **Locality:** Each rendering strategy lives in its own module. Understanding "how does scale-chord rendering work?" means reading one file, not tracing through 4 service calls.
- **Leverage:** Adding a new display mode (e.g., arpeggio, tab view) means adding a new renderer implementation, not modifying the orchestration service.
- **Testability:** Renderer implementations can be tested with pure function inputs/outputs — no Angular TestBed needed.

---

## Candidate 3: PatternBuilderService — Duplicated pattern resolution

**Recommendation:** Worth exploring

### Files involved
- [`src/app/services/pattern-builder.service.ts`](src/app/services/pattern-builder.service.ts)
- [`src/app/services/tonal-facade.service.ts`](src/app/services/tonal-facade.service.ts)
- [`src/app/domain/domain.service.ts`](src/app/domain/domain.service.ts)

### Problem
When `DomainService.handleShowPattern()` runs, it calls **both** `FretboardOrchestrationService.displayScale()` (which resolves the pattern via `TonalFacadeService.resolvePattern()`) **and** `PatternBuilderService.setCurrentPattern()` (which re-resolves the same pattern from `SCALE_PATTERNS`/`CHORD_PATTERNS` intervals). The same musical concept is resolved twice — once for rendering, once for metadata.

**Deletion test:** Deleting `PatternBuilderService` would concentrate its `currentPattern` and `relatedChord` signals into `DomainService` or `FretboardStateService`. The complexity would concentrate — a good sign. But the `PatternInfo` construction logic (intervals, semitones, steps) would need a home.

This is a **locality violation**: understanding "what happens when a user selects a scale" requires reading two separate call chains that do overlapping work.

### Solution
Have `TonalFacadeService.resolvePattern()` return a richer result that includes both the simplified notes *and* the interval metadata (`PatternInfo`). Then `PatternBuilderService` becomes a thin wrapper that extracts the `PatternInfo` from the resolution result and exposes it as signals. The double resolution is eliminated — one call to `TonalFacadeService` produces both the rendering data and the metadata.

### Before/After

**Before — Double resolution:**
```mermaid
flowchart LR
    DS[DomainService.handleShowPattern]
    DS --> OS[FretboardOrchestrationService.displayScale]
    OS --> TS1[TonalFacadeService.resolvePattern]
    TS1 -->|simplified notes| OS
    DS --> PB[PatternBuilderService.setCurrentPattern]
    PB -->|re-resolves from SCALE_PATTERNS| PB2[resolveNotesFromIntervals]
```

**After — Single resolution:**
```mermaid
flowchart LR
    DS[DomainService.handleShowPattern]
    DS --> TS[TonalFacadeService.resolvePattern]
    TS -->|ResolvedPattern + PatternInfo| DS
    DS --> OS[FretboardOrchestrationService]
    DS --> PB[PatternBuilderService]
    PB -->|wraps PatternInfo as signals| PB
```

### Benefits
- **Locality:** Understanding pattern resolution means reading one method, not tracing two parallel paths.
- **Performance:** Eliminates redundant computation (pattern interval walking happens once instead of twice).
- **Leverage:** `PatternBuilderService` becomes a thin signal wrapper — easier to test, easier to replace.

---

## Candidate 4: DomainService — Growing command handler surface

**Recommendation:** Worth exploring

### Files involved
- [`src/app/domain/domain.service.ts`](src/app/domain/domain.service.ts)
- [`src/app/domain/commands.ts`](src/app/domain/commands.ts)
- [`src/app/domain/queries.ts`](src/app/domain/queries.ts)

### Problem
`DomainService` has grown to 387 lines with 8 command handlers and 8 query handlers. It injects 5 services directly. The registry pattern keeps dispatch clean, but the handlers themselves are growing in complexity — `handleShowPattern` calls orchestration, pattern builder, and emits state; `handleResolveShape` calls shape resolver, note service, orchestration, and computes fret ranges.

**Deletion test:** Deleting `DomainService` would force all its handlers into callers (`HomePageComponent`, AI tools). The complexity would *scatter* — a bad sign. But the module is becoming **shallow** in the sense that its interface (the set of command/query types) is growing faster than the implementation complexity per handler.

The real friction: adding a new command requires modifying `DomainService` in 3 places (type registration, handler method, imports). This violates the **open/closed principle** at the module level.

### Solution
Extract each handler into its own **handler module** — a separate class per command/query type that implements a common `CommandHandler` or `QueryHandler` interface. `DomainService` becomes a pure registry that discovers and wires handlers. This is a natural evolution of the existing registry pattern — the registry currently maps strings to lambdas; the next step is mapping strings to injectable handler classes.

### Before/After

**Before — Monolithic handler class:**
```mermaid
flowchart LR
    DS[DomainService 387 lines]
    DS --> H1[handleShowPattern]
    DS --> H2[handleShowInterval]
    DS --> H3[handleComparePatterns]
    DS --> H4[handleSetView]
    DS --> H5[handleSetEmphasis]
    DS --> H6[handleClearView]
    DS --> H7[handleResolveShape]
    DS --> H8[handleSetAiMode]
    DS --> Q1[handleGetPatternDetails]
    DS --> Q2[handleDetectChord]
    DS --> Q3[handleDetectScale]
    DS --> Q4[handleGetKeyAnalysis]
    DS --> Q5[handleGetAvailableShapes]
    DS --> Q6[handleResolveShapeQuery]
```

**After — Per-handler modules:**
```mermaid
flowchart LR
    DS[DomainService registry]
    DS --> R1[ShowPatternHandler]
    DS --> R2[ShowIntervalHandler]
    DS --> R3[ComparePatternsHandler]
    DS --> R4[SetViewHandler]
    DS --> R5[ClearViewHandler]
    DS --> R6[ResolveShapeHandler]
    DS --> R7[SetAiModeHandler]
    subgraph queries
        Q1[GetPatternDetailsHandler]
        Q2[DetectChordHandler]
        Q3[DetectScaleHandler]
    end
```

### Benefits
- **Locality:** Each handler's logic lives in one file. Understanding "what happens on show-pattern?" means reading one small class, not scrolling through 387 lines.
- **Leverage:** The registry pattern becomes truly open/closed — new commands don't modify existing handler files.
- **Testability:** Each handler can be tested in isolation with a mock `DomainState` signal and fake service dependencies.
- **AI-navigability:** A developer looking for "where is the compare-patterns logic?" can find `ComparePatternsHandler` by name, not grep through a large file.

---

## Candidate 5: FretboardDisplayService — Derived state from two sources

**Recommendation:** Speculative

### Files involved
- [`src/app/services/fretboard-display.service.ts`](src/app/services/fretboard-display.service.ts)
- [`src/app/services/fretboard-state.service.ts`](src/app/services/fretboard-state.service.ts)
- [`src/app/domain/domain.service.ts`](src/app/domain/domain.service.ts)

### Problem
Per ADR 0005, `FretboardDisplayService` is the "single source of derived state". But it reads from **two** sources: `DomainService.currentState()` (immutable signal) for `markerDisplayMode` and `emphasis`, and `FretboardStateService.notes` (mutable array) + `scaleChordState()` (signal) for note positions and roles.

The `getMarkerCssClass()` and `getRoleCssClass()` methods are called from Angular templates during change detection. They read mutable state at arbitrary times, creating a **timing dependency** — the mutable state must be updated *before* change detection runs, or the display will be inconsistent.

**Deletion test:** Deleting this module would force its logic into templates or component classes — the complexity would *scatter*. The module itself is not shallow, but its dependency on two state sources makes it fragile.

### Solution
This candidate is **speculative** because it depends on Candidate 1 (mutable state → immutable snapshot). Once `FretboardStateService` produces an immutable `FretboardSnapshot`, `FretboardDisplayService` can derive all its CSS classes from a single source: the snapshot + `DomainState`. The timing dependency disappears because the snapshot is updated atomically before change detection.

### Before/After

**Before — Two state sources:**
```mermaid
flowchart LR
    FDS[FretboardDisplayService]
    FDS -->|reads emphasis markerDisplayMode| DS[DomainService.currentState signal]
    FDS -->|reads notes scaleChordState| SS[FretboardStateService mutable]
    FDS -->|reads lastRoles| MS[MarkerRoleService signal]
    FDS -->|getMarkerCssClass| TEMPLATE[Angular template]
    FDS -->|getRoleCssClass| TEMPLATE
```

**After — Single snapshot source:**
```mermaid
flowchart LR
    FDS[FretboardDisplayService]
    FDS -->|reads snapshot| SS[FretboardStateService.snapshot signal]
    FDS -->|reads DomainState| DS[DomainService.currentState signal]
    FDS -->|derives CSS classes| TEMPLATE[Angular template]
```

### Benefits
- **Locality:** All derived state comes from two well-defined immutable sources. No need to reason about when mutable state was last updated.
- **Reliability:** Eliminates the timing dependency between mutation and change detection.
- **Testability:** `FretboardDisplayService` can be tested with a snapshot fixture + domain state fixture — no Angular change detection needed.

---

## Top Recommendation

**Tackle Candidate 1 first: FretboardStateService — Mutable state leak.**

This is the foundational issue. The mutable `GuitarNote[]` is the root cause of:

- **Candidate 5** (two state sources) — depends on the snapshot pattern from Candidate 1
- **Candidate 2** (no seam) — the pipeline would be easier to refactor if it produced snapshots instead of mutating objects
- Testing friction — tests for `FretboardDisplayService`, `FretboardOrchestrationService`, and `MarkerRoleService` all need to set up mutable state carefully
- AI-navigability — new developers spend time understanding which methods mutate which fields

The `FretboardSnapshot` value object is a small, well-contained change that unlocks improvements across the rest of the architecture. It also has the strongest deletion-test signal: the module is clearly shallow, and the fix is well-understood (immutable snapshot pattern, already used by `DomainState`).

After Candidate 1, tackle **Candidate 2** (pipeline seam) — the renderer interface pattern will be easier to introduce once the pipeline produces snapshots instead of mutating objects.

---

## Which of these would you like to explore?

The next step is to pick one candidate and run the `/grilling` skill to walk through the design tree — constraints, dependencies, the shape of the deepened module, what sits behind the seam, what tests survive.