# ADR 0010: Session State Persistence for Lesson Continuity

**Status:** Proposed (2026-12-01)
**Context:** P41 — Utrata stanu lekcji po refreshie (CRITICAL)

---

## Decision

Persist lesson session state (DomainState, chat messages, thread metadata) in a new `session_state` table in the PostgreSQL database, accessible via REST endpoints `GET/PUT /api/chat/threads/:id/state`.

## Context

The application has a Lesson Mode where an AI agent guides the user through structured exercises on the fretboard. Currently, all state is in-memory:

- `DomainState` in `signal<DomainState>` in `DomainService`
- `ChatMessage[]` in `signal<ChatMessage[]>` in `ChatService`
- Thread ID, lesson mode flags as private fields in `ChatService`

After a page refresh, all state is lost. The user sees a broken UI (cursor `|` character, disabled submit button) instead of their active lesson.

The backend already has:
- A `chat_threads` table tracking conversation threads per user
- Thread ownership validation on `POST /api/chat`
- A `ProgressApiService` for lesson progress and exercise results

## Alternatives Considered

### localStorage (client-side only)

- **Pros:** No backend changes, fast to implement, works offline
- **Cons:** Lost on logout/login, lost on different device, lost on browser cache clear, no thread continuity across sessions
- **Verdict:** Rejected — the user explicitly wants state to survive logout/login

### DeepAgents SDK (`@langchain/angular`)

- **Pros:** Built-in thread persistence, reconnection, `stream.values` for custom state
- **Cons:** Requires full migration from NDJSON to SDK (backend LangGraph API server, frontend `@langchain/angular`), does not solve DomainState persistence out of the box, blocked by unresolved migration decision
- **Verdict:** Not ready — P41 is CRITICAL and cannot wait for SDK migration

### Backend persistence (chosen)

- **Pros:** Survives refresh, logout/login, works across devices; data in database is independent of transport layer; extends existing `chat_threads` infrastructure
- **Cons:** Requires backend changes (new table, new endpoints), adds network latency on save

## Consequences

1. **New database table** `session_state` with columns: `threadId`, `userId`, `domainState` (JSONB), `messages` (JSONB), `lessonId`, `waitingForUser`, `exerciseId`, `updatedAt`
2. **New REST endpoints**: `GET /api/chat/threads/:id/state` and `PUT /api/chat/threads/:id/state`
3. **New frontend service**: `SessionStateService` for save/load/clear operations
4. **Modified ChatService**: auto-save state on changes (debounced), restore on init
5. **Modified AppPageComponent**: attempt session restoration before starting a new lesson

## Relationship to DeepAgents SDK Migration

The `session_state` table stores **domain data** (DomainState, messages), not transport data. When the SDK is adopted in the future:

- The transport mechanism will change (NDJSON → SDK streams)
- The `stream.values` mechanism may replace the `GET/PUT` endpoints for DomainState
- **But the data in `session_state` remains valid** — it is the source of truth regardless of transport
- The SDK migration should REUSE `session_state` data, not ignore it

This is documented in the implementation plan at [`plans/p41-lesson-state-persistence.md`](../plans/p41-lesson-state-persistence.md) (section 6).

## Files Involved

### Backend (guitar-neck-agent)

| File | Change |
|------|--------|
| `src/db/schema/session_state.ts` | NEW — Drizzle schema |
| `src/db/schema/index.ts` | Add export |
| `src/routes/session.ts` | NEW — GET/PUT endpoints |
| `src/index.ts` | Register router |

### Frontend (guitar-neck-ui)

| File | Change |
|------|--------|
| `src/app/services/session-state.service.ts` | NEW — HTTP service |
| `src/app/chat/services/chat.service.ts` | Add save/restore logic |
| `src/app/app-page/app-page.component.ts` | Add restore attempt |
| Various `*.spec.ts` | Tests |