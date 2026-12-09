# P56: DomainState snapshot in chat requests — fix agent seeing empty fretboard

## Problem

When the user selects Compare mode (C major scale + C major chord), clicks "Pokaż",
and then asks "co widzę?", the AI agent describes an empty fretboard instead of the
actual comparison view.

### Root cause — two independent bugs

**FE (stream-helper.ts):** `processStream()` builds a `ChatBody` for `POST /api/chat`
but omits the `domainState` field. The BE receives `domainState: undefined` and falls
back to `DEFAULT_DOMAIN_STATE` (empty fretboard). The `ChatBody.domainState` is
optional (`?`), so the compiler doesn't catch this.

**BE (domain-tools.ts):** The `get_current_view` tool returns only `mode`, `rootNote`,
and `patternName`. When Compare mode is active (`mode: 'scale-chord'`), the agent
cannot see the `compareTarget` (the second pattern). Even if domainState were sent,
the agent would only see half the picture.

## Solution

### FE changes

1. **`ChatBody.domainState` → required** (remove `?` from `ChatBody` interface in
   [`src/app/services/chat-api.service.ts`](../src/app/services/chat-api.service.ts)).
   This makes the compiler flag any place that builds a `ChatBody` without domainState.

2. **Add `getDomainState: () => DomainState` parameter to `processStream()`** in
   [`src/app/chat/services/stream-helper.ts`](../src/app/chat/services/stream-helper.ts).
   This is a getter function, not a value — `processStream()` calls it lazily when
   building the `ChatBody`, just before `agentApi.send()`. This ensures:
   - The initial message gets the current state at send time
   - A queued message (sent in the `finally` block) gets the state *after* the
     previous agent response has modified the fretboard

3. **Pass `this.domainService.currentState` (signal getter, no `()`)**
   in `free-chat.service.ts` and `lesson-chat.service.ts`. The signal's `.asReadonly()`
   returns a getter function that matches `() => DomainState`.

### BE changes

4. **Extend `get_current_view` result** in
   [`src/tools/domain-tools.ts`](../guitar-neck-agent/src/tools/domain-tools.ts)
   to include `compareTarget` when `mode === 'scale-chord'`.

### Tests

5. **FE regression test:** Verify that after a view change, the next request includes
   the new snapshot — including for messages queued during loading.

6. **BE unit test:** Verify `get_current_view` returns both patterns when
   `compareTarget` is set (C major scale + E major chord).

### Verification

7. **Manual E2E:** C major + E major → "co widzę?" → agent should describe both
   patterns and identify which notes belong to the scale and which don't.

## Files affected

### FE (guitar-neck-ui)

- `src/app/services/chat-api.service.ts` — `ChatBody.domainState` required
- `src/app/chat/services/stream-helper.ts` — add domainState param to processStream
- `src/app/chat/services/free-chat.service.ts` — pass domainState
- `src/app/chat/services/lesson-chat.service.ts` — pass domainState

### BE (guitar-neck-agent)

- `src/tools/domain-tools.ts` — add compareTarget to get_current_view result
- `src/tools/domain-tools.spec.ts` — test compareTarget in get_current_view

## Groomed: 2026-12-09