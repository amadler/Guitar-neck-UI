# Audit Project Backlog — 2026-12-01

## Summary

Audit of project backlog, changelog, plans, and documentation for the Guitar Neck UI project.

---

## 1. BACKLOG.md Status Overview

### DONE items — verified in code

| Item | Description | Verification |
|------|-------------|-------------|
| **P12** | FretboardSnapshot immutable refactor | ✅ `FretboardSnapshot` interface exists, `GuitarNote` is immutable interface, `FretboardStateService` uses `signal<FretboardSnapshot \| null>` |
| **P17** | Frontend Integration (auth, credentials, progress) | ✅ Auth service, login/register, settings, progress tracking all present |
| **P18** | DomainService registry→switch + ExerciseService split | ✅ `switch (command.type)` in `execute()`, `ExerciseService` separated, 19 tests |
| **P19** | Vitest import cleanup | ✅ `@types/jasmine` and `jasmine-core` removed, AGENTS.md updated |
| **P21** | Markdown rendering | ✅ `renderMarkdown()` in `helpers.ts`, used in `chat.component.ts` |
| **P31** | Angular NG0955 track duplicates | ✅ All `@for` in `pattern-display.component.html` use `track $index` |
| **P32** | Angular NG0956 track by identity | ✅ Chat component uses `track $index` |
| **P33** | Favicon 404 | ✅ `public/favicon.ico` exists, `angular.json` includes `public/` in assets, `index.html` has `<link rel="icon">` |
| **P36** | Fretboard dot cursor | ✅ `.fretboard__dot--non-interactive` class exists in `freatboard.component.scss` |
| **P40** | New auth endpoints (change/reset password) | ✅ All components and tests present |

### ⚠️ P39 — CHROMA_MAP enharmonic equivalents — NOT VERIFIED

**Status in BACKLOG:** DONE (implemented on branch `new-fe-endpoints`, tests pass)

**Actual code:** The `CHROMA_MAP` in [`src/app/shared/note-utils.ts`](src/app/shared/note-utils.ts) does **NOT** contain the enharmonic equivalents (`E#`, `B#`, `F##`, `C##`, etc.) that were supposed to be added. The current code only has the basic 18 entries.

**Finding:** The fix was implemented on branch `new-fe-endpoints` but that branch was **never merged to `master`** (current branch is `master`). The P39 changes are lost unless the branch still exists.

**Recommendation:** Either merge `new-fe-endpoints` or re-implement P39 on `master`.

### OPEN items — unchanged

| Item | Description | Plan file |
|------|-------------|-----------|
| **P13** | FretboardOrchestrationService — Pipeline with no seam | `plans/architecture-review-2026-09-10.md` |
| **P14** | PatternBuilderService — Duplicated pattern resolution | `plans/architecture-review-2026-09-10.md` |
| **P15** | DomainService — Growing command handler surface | `plans/architecture-review-2026-09-10.md` |
| **P16** | FretboardDisplayService — Derived state from two sources | `plans/architecture-review-2026-09-10.md` |
| **P20** | enabledStrings — brak walidacji w selectNote i UI | `plans/fix-enabledstrings-bugs.md` |
| **P22** | Wynik ćwiczenia na gryfie | `plans/exercise-result-on-fretboard.md` |
| **P23** | Bezpośrednie wejście do gryfu ze strony głównej | `plans/ux-ui-audit-2026-10-05.md` |
| **P24** | Ujednolicenie języka interfejsu na polski | `plans/ux-ui-audit-2026-10-05.md` |
| **P25** | Czytelność markerów i dostępność legendy | `plans/ux-ui-audit-2026-10-05.md` |
| **P26** | Lekcja jako sekwencja | `plans/lesson-sequence-redesign.md` |
| **P27** | Spójność wizualna formularzy auth | `plans/ux-ui-audit-2026-10-05.md` |
| **P28** | Wykorzystanie powierzchni czatu na desktopie | `plans/ux-ui-audit-2026-10-05.md` |
| **P29** | Porządkowanie typografii i hierarchii | `plans/ux-ui-audit-2026-10-05.md` |
| **P30** | Mobile redesign | `plans/mobile-redesign.md` |
| **P34** | Niejednoznaczne etykiety strun E | `test-results/qa-crash-test-report.md` |
| **P35** | Przycisk "Wyślij" wyłączony przy starcie lekcji | `test-results/qa-crash-test-report.md` |
| **P38** | Nieobserwowalne requesty sieciowe podczas AI Chat | `test-results/qa-crash-test-report.md` |

---

## 2. Plans Directory — Completeness Check

### Plans that are fully completed and candidates for archiving:

| Plan file | Linked from | Status |
|-----------|-------------|--------|
| `fix-vitest-jasmine-inconsistency.md` | P19 | ✅ DONE |
| `domain-service-refactor-plan.md` | P18 | ✅ DONE |
| `p21-markdown-rendering.md` | P21 | ✅ DONE |
| `p31-ng0955-track-pattern-display.md` | P31 | ✅ DONE |
| `p32-ng0956-track-chat.md` | P32 | ✅ DONE |
| `p33-favicon.md` | P33 | ✅ DONE |
| `show-intervals-implementation-plan.md` | v0.10.0 | ✅ Implemented |
| `analysis-per-plan.md` | — | Analysis doc, superseded |
| `audit-report-2026-10-06.md` | — | Previous audit, historical |
| `domain-service-pattern-analysis.md` | — | Analysis doc, superseded |

### Plans that should NOT be archived (still relevant):

| Plan file | Linked from | Status |
|-----------|-------------|--------|
| `architecture-review-2026-09-10.md` | P13-P16 | ⏳ Partially done (P12 done, P13-P16 OPEN) |
| `exercise-result-on-fretboard.md` | P22 | ⏳ OPEN |
| `fix-enabledstrings-bugs.md` | P20 | ⏳ OPEN |
| `lesson-sequence-redesign.md` | P26 | ⏳ OPEN |
| `mobile-redesign.md` | P30 | ⏳ OPEN |
| `ux-ui-audit-2026-10-05.md` | P21-P30 | ⏳ Partially done (P21 done, P22-P30 OPEN) |
| `p20-enabledstrings-validation.md` | P20 | ⏳ OPEN |
| `deployment-checklist.md` | — | 📋 Still relevant for next deploy |
| `deployment-plan.md` | — | 📋 Still relevant for next deploy |
| `qa-crash-test-report-phase2.md` | — | 📋 QA report, still relevant |
| `be-markdown-content-type.md` | — | 📋 Backend plan, not FE scope |

---

## 3. Documentation Currency

### README.md
- **Status:** ❌ Outdated
- **Issues:** Still shows the generic `coding-agent-workflow` template. Does not reflect the actual Guitar Neck UI project. No mention of Angular, Tonal.js, Cloudflare deployment, or any project-specific features.
- **Recommendation:** Rewrite to reflect actual project.

### PRODUCT_OVERVIEW.md
- **Status:** ✅ Mostly current
- **Issues:** Minor — "Planowany Rozwój" section mentions plans that are now implemented (e.g., exercise system, AI chat). Should be updated to reflect current state.
- **Recommendation:** Minor update to "Planowany Rozwój" section.

### CHANGELOG.md
- **Status:** ✅ Current
- **Issues:** None found. v0.15.0 entry properly records the BACKLOG cleanup.

---

## 4. Inconsistencies Found

### 4.1. P39 — Lost implementation
The `CHROMA_MAP` enharmonic fix was implemented on branch `new-fe-endpoints` but never merged to `master`. The BACKLOG shows DONE, but the code doesn't have the changes.

### 4.2. P37 — Missing from BACKLOG
P37 (AI Chat button text mismatch) was fixed in v0.13.0 and recorded in CHANGELOG, but never had a BACKLOG entry. The previous audit (2026-10-06) moved it to CHANGELOG.

### 4.3. P36 — Duplicate separator in BACKLOG.md
Lines 1075-1077 in BACKLOG.md have a duplicate `---` separator after P36's DONE status.

### 4.4. README.md — Generic template
README.md still shows the generic `coding-agent-workflow` template content instead of project-specific documentation.

---

## 5. Recommendations

1. **Archive completed plans** — 10 plans are fully completed and can be archived to `archived-plans_2026-12-01.zip`
2. **Fix P39** — Either merge `new-fe-endpoints` branch or re-implement the CHROMA_MAP enharmonic equivalents on `master`
3. **Update README.md** — Replace generic template with project-specific documentation
4. **Minor PRODUCT_OVERVIEW.md update** — Refresh "Planowany Rozwój" section
5. **Fix P36 duplicate separator** — Remove extra `---` in BACKLOG.md around line 1075-1077