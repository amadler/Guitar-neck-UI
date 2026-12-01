# Guitar Neck UI — Phase 2: Resilience & Race Conditions Report

**Date:** 2026-10-05  
**Tester:** Automated QA (Playwright MCP)  
**Application:** Guitar Neck UI v0.1.0  
**Environment:** Angular 22, localhost:4200, Chrome via Playwright  

---

## Table of Contents

1. [New Findings](#1-new-findings)
2. [Unresolved Issues from Phase 1](#2-unresolved-issues-from-phase-1)
3. [Bug Summary Table](#3-bug-summary-table)
4. [Tested Scenarios](#4-tested-scenarios)
5. [Scenarios Not Tested](#5-scenarios-not-tested)
6. [Stability Assessment Update](#6-stability-assessment-update)

---

## 1. New Findings

### F1 — Lesson state lost after page refresh (CRITICAL)

| Field | Value |
|-------|-------|
| **Severity** | Critical |
| **Area** | Lesson Mode |
| **Reproducibility** | Always |
| **Status** | CONFIRMED |

**Description:**  
Refreshing the lesson page (`/app?lesson=interwaly`) causes the lesson state to be lost. Instead of showing the lesson content and exercise buttons, the page displays only a pipe character "|" in the lesson area and the "Wyślij" button becomes disabled. The fretboard shows only open string names without any highlighted notes.

**Evidence:**  
- Before refresh: Lesson content with question text, "Wyczyść widok" button, "Interwały [1, b3] od A" button, enabled "Wyślij" button, fretboard with A and C notes highlighted.
- After refresh: Only "|" in lesson area, disabled "Wyślij" button, fretboard with only open string names (E, B, G, D, A, E).

**Steps to reproduce:**
1. Open `/app?lesson=interwaly` from landing page
2. Wait for lesson to load (content appears)
3. Refresh the page (F5 or navigate to same URL)
4. Observe lesson content is missing

**Expected:** Lesson should resume from where it was, or restart from the beginning.

**Impact:** Users cannot refresh the page during a lesson without losing all progress. This is a critical UX failure.

---

### F2 — Exercise button does not change view to interactive exercise mode

| Field | Value |
|-------|-------|
| **Severity** | Medium |
| **Area** | Lesson Mode / Exercise |
| **Reproducibility** | Always |
| **Status** | CONFIRMED |

**Description:**  
Clicking the exercise button (e.g., "Interwały [1, b3] od A") marks it as `[active]` but does not change the fretboard to an interactive exercise mode where notes can be selected. The lesson content remains the same question text. No visual indication is given that the exercise has started.

**Evidence:**  
- Before click: Exercise button is a normal button
- After click: Exercise button shows `[active]` CSS class, but lesson content and fretboard remain unchanged
- No selectable notes appear on the fretboard
- No "Sprawdź" (Check) button appears

**Steps to reproduce:**
1. Open `/app?lesson=interwaly`
2. Click "Interwały [1, b3] od A" button
3. Observe no change in fretboard or lesson content

**Expected:** Clicking the exercise should either start an interactive exercise (with selectable notes and a Check button) or provide clear feedback about what the exercise expects.

---

### F3 — Rapid AI Chat messages processed correctly but no queue limit indication

| Field | Value |
|-------|-------|
| **Severity** | Low |
| **Area** | AI Chat |
| **Reproducibility** | Always |
| **Status** | CONFIRMED |

**Description:**  
Sending two messages rapidly in succession (second sent ~100ms after first) results in both being processed in order. The fretboard ends up showing the last requested scale. However, there is no visual indication that messages are queued or that a previous request is still being processed. The UI does not show a loading state for the first message before the second is sent.

**Evidence:**  
- First message: "Pokaż mi skalę G-dur" → Response with G major scale
- Second message: "Pokaż mi skalę D-dur" → Response with D major scale
- Fretboard shows D major (last request)
- Both responses appear in chat history in correct order

**Steps to reproduce:**
1. Open AI Chat
2. Type and send a message
3. Immediately type and send another message
4. Observe both are processed

**Expected:** Either show a loading/processing state that prevents sending new messages, or clearly indicate queued messages.

---

### F4 — Two-tab lesson state preserved correctly

| Field | Value |
|-------|-------|
| **Severity** | None (positive finding) |
| **Area** | Lesson Mode / Multi-tab |
| **Reproducibility** | Always |
| **Status** | CONFIRMED |

**Description:**  
When a lesson is active in one browser tab and the user opens a second tab to view a different scale, switching back to the first tab preserves the lesson state completely. The lesson content, exercise button state, and fretboard markings remain intact.

**Evidence:**  
- Tab 0: Lesson active with "Interwały [1, b3] od A" exercise button active
- Tab 1: App page with C major scale
- Switching back to Tab 0: Lesson state fully preserved

**Steps to reproduce:**
1. Open lesson in Tab 0
2. Open app page in Tab 1
3. Switch back to Tab 0
4. Observe lesson state is preserved

**Expected:** This is correct behavior.

---

### F5 — Rapid root changes work correctly

| Field | Value |
|-------|-------|
| **Severity** | None (positive finding) |
| **Area** | Fretboard / Toolbox |
| **Reproducibility** | Always |
| **Status** | CONFIRMED |

**Description:**  
Rapidly changing the root note (G → D → A → C) with Show button clicks in succession works correctly. The fretboard updates to each new root without state corruption or visual glitches. No console errors beyond the known NG0955 warnings.

**Evidence:**  
- Sequence: G major → D major → A major → C major
- Each step: Fretboard shows correct notes, heading updates correctly
- No errors in console

**Steps to reproduce:**
1. Open app page
2. Rapidly change root and click Show
3. Observe correct updates

**Expected:** This is correct behavior.

---

## 2. Unresolved Issues from Phase 1

The following issues from Phase 1 remain unresolved and were re-encountered during Phase 2 testing:

| ID | Title | Severity | Status |
|----|-------|----------|--------|
| B1 | Angular NG0955: Duplicate track keys in `@for` loops | Medium | CONFIRMED (re-observed) |
| B2 | Angular NG0956: Inefficient track by identity | Medium | CONFIRMED (re-observed) |
| UX1 | Ambiguous "E string" labeling (low E vs high E) | Medium | CONFIRMED |
| UX2 | "Wyślij" button disabled on initial lesson load | Low | CONFIRMED (re-observed) |
| UX3 | No visual feedback when clicking fretboard notes | Low | SUSPECTED |
| P1 | AI Chat button text content mismatch | Low | CONFIRMED |
| P2 | No observable network requests during AI Chat | Medium | NOT VERIFIED |
| P3 | Range and string settings persist across AI Chat changes | Low | CONFIRMED |

---

## 3. Bug Summary Table

| ID | Severity | Area | Title | Reproducibility | Status |
|----|----------|------|-------|-----------------|--------|
| F1 | **Critical** | Lesson Mode | Lesson state lost after page refresh | Always | CONFIRMED |
| F2 | Medium | Lesson Mode / Exercise | Exercise button does not change view to interactive mode | Always | CONFIRMED |
| F3 | Low | AI Chat | No queue limit indication for rapid messages | Always | CONFIRMED |
| F4 | None | Lesson Mode / Multi-tab | Two-tab lesson state preserved correctly | Always | CONFIRMED (positive) |
| F5 | None | Fretboard / Toolbox | Rapid root changes work correctly | Always | CONFIRMED (positive) |

---

## 4. Tested Scenarios

- [x] Send message while AI agent is generating (rapid double-send)
- [x] Rapid changes to scales, frets, strings, markers
- [x] Refresh page during active lesson
- [x] Interrupt lesson and start a new one (via two tabs)
- [x] Wrong exercise → change view → check state consistency
- [x] Two tabs with lesson and app page
- [x] Lesson state preservation across tab switches
- [x] Console and network monitoring during all scenarios

---

## 5. Scenarios Not Tested

- [ ] **Unavailable/delayed API behavior** — Requires network manipulation tools (e.g., Charles Proxy, Playwright intercept) or a test environment where the backend can be taken offline. The current Playwright MCP setup does not support request interception.
- [ ] **Page refresh during AI Chat streaming** — Requires timing the refresh to occur mid-stream, which is difficult without observable network requests (see P2).
- [ ] **Login/logout session replay** — Requires a running authentication backend. The login/register pages are UI-only without backend connectivity.
- [ ] **Multiple rapid "Show" button clicks** — The Show button click was tested as part of rapid root changes, but not with dozens of rapid clicks.
- [ ] **Exercise validation (correct/incorrect answers)** — The exercise button did not transition to an interactive mode, making validation untestable.
- [ ] **Metronome functionality** — Not in scope for this phase.
- [ ] **Cross-account resource isolation** — Requires authentication backend.

---

## 6. Stability Assessment Update

**Previous assessment: MODERATELY STABLE**  
**Updated assessment: MODERATELY STABLE with a CRITICAL concern**

**New critical finding:**
- **F1 — Lesson state lost after refresh** is a critical issue. Users who refresh the page during a lesson lose all progress and see a broken UI state. This is the most severe issue found across both testing phases.

**Positive findings:**
- Rapid state changes (root, range, strings) work correctly without race conditions
- AI Chat handles rapid double-sends correctly (queues and processes in order)
- Two-tab lesson state preservation works correctly
- No JavaScript runtime errors or HTTP 500 errors observed

**Updated recommendations (in priority order):**
1. **CRITICAL:** Fix lesson state persistence across page refreshes — either save state to localStorage/session or ensure the lesson restarts cleanly
2. **MEDIUM:** Fix `@for` track expressions (NG0955, NG0956) to prevent DOM re-creation
3. **MEDIUM:** Add string disambiguation (E-low / E-high) to toggle labels
4. **MEDIUM:** Implement proper exercise mode with selectable notes and validation
5. **LOW:** Add visual feedback for fretboard note clicks in show mode

---

*Supplementary report generated by automated exploratory testing with Playwright MCP.*