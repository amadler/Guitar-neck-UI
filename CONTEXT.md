# Ubiquitous Language — Guitar Neck Domain

> Context: single-context repository (no CONTEXT-MAP.md needed).
> This file defines domain terms only — no implementation details.

## Conversation Modes

| Term | Definition |
|------|------------|
| **Tool Mode** | A view mode where the fretboard is controlled by the Toolbox (dropdowns, buttons). Chat is hidden. No AI context. The user can toggle AI on later to ask about what they see. |
| **Free Chat** | A persistent conversation thread with the AI assistant. No lesson context. The AI sees the current domain state and answers questions about scales, chords, intervals. Has its own thread ID, persists to backend. Can be cleared on user request. |
| **Lesson** | A structured learning session led by the AI. Has its own thread ID, lesson content loaded into agent context, exercises with selection mode. Persists to backend separately from Free Chat. |

## Thread Types

| Term | Definition |
|------|------------|
| **Free Chat Thread** | A conversation thread for Free Chat mode. Created on first `action=ai-mode`, persisted in `session_state` table with `lessonId=null`. Restored on subsequent visits. |
| **Lesson Thread** | A conversation thread for Lesson mode. Created on `?lesson=` if no saved state exists. Persisted with `lessonId` set. Restored via `tryRestoreSession()`. |
| **Thread Separation** | The principle that Free Chat and Lesson have independent threads, messages, and state. Switching between them preserves both states without interference. |

## Navigation Intents

| Term | Query Param | Effect |
|------|-------------|--------|
| **Show Pattern** | `action=show-pattern` | Opens Tool Mode with the pattern toolbox active. No AI. |
| **Show Intervals** | `action=show-intervals` | Opens Tool Mode with the interval toolbox active. No AI. |
| **Compare** | `action=compare` | Opens Tool Mode with the compare toolbox active. No AI. |
| **AI Mode** | `action=ai-mode` | Opens Free Chat. AI assistant ready to answer questions. |
| **Start Lesson** | `?lesson=lessonId` | Opens or resumes a Lesson. AI takes control of the fretboard. |

## State Rules

- **Tool Mode and AI are orthogonal dimensions.** Tool Mode sets the fretboard. AI (when enabled) provides conversation about whatever is on the fretboard.
- **Free Chat never overrides the fretboard.** It reads the current domain state but does not change it (unless the user asks it to).
- **Lesson overrides the fretboard.** The lesson agent controls what is shown and runs exercises.
- **Free Chat and Lesson have separate threads.** Switching between them does not mix their conversation histories.