# PR 4: Close AG-UI Migration — Multi-Repo Plan

**Start point:** Backend `master` (b8dcbda), Frontend `feature/PR4-agui-cleanup` (21e54f8)

---

## Overview

Four interdependent work items across backend (guitar-neck-agent) and frontend (Guitar neck UI) to close the AG-UI migration.

```mermaid
flowchart TD
    subgraph "Backend (guitar-neck-agent)"
        A1["1. DB Migration 0004<br/>interrupt_ids jsonb column"]
        A3["3. GET /state fallback<br/>graph getState() for old sessions"]
    end
    
    subgraph "Frontend (Guitar neck UI)"
        A2["2. Cleanup after resume<br/>interruptIds: [], resume guard"]
    end
    
    subgraph "DevOps"
        A4["4. deploy.sh reorder<br/>frontend AFTER backend health"]
    end
    
    A1 --> A3
    A3 --> A4
    A2 --> A4
```

---

## Item 1: DB Migration — add `interrupt_ids` column

**Repo:** `guitar-neck-agent`
**Branch:** `master` (new commit on master)

### Context
- Schema [`session_state.ts`](C:\code\Guitar-neck-app\guitar-neck-agent\src\db\schema\session_state.ts) already has `interruptIds: jsonb("interrupt_ids")`
- Migration 0003 created the table **without** this column (see [`0003_add_session_state.sql`](C:\code\Guitar-neck-app\guitar-neck-agent\src\db\migrations\0003_add_session_state.sql))
- Need migration 0004 to add it

### Steps

1. **Create `0004_add_interrupt_ids.sql`** in `src/db/migrations/`:
```sql
ALTER TABLE "session_state" ADD COLUMN "interrupt_ids" jsonb;
--> statement-breakpoint
```

2. **Create `0004_snapshot.json`** — copy `0003_snapshot.json` and update:
   - `"id"` → `"0004_add_interrupt_ids"` 
   - Add the new column to `session_state` table definition:
     ```json
     "interrupt_ids": {
       "name": "interrupt_ids",
       "type": "jsonb",
       "primaryKey": false,
       "notNull": false
     }
     ```

3. **Update `_journal.json`** — append new entry:
```json
{
  "idx": 4,
  "version": "7",
  "when": <current_timestamp>,
  "tag": "0004_add_interrupt_ids",
  "breakpoints": true
}
```

4. **Verify on local PostgreSQL** — run migrations from 0000 to 0004, confirm column exists:
```sql
\d session_state
-- should show interrupt_ids column
```

### Files changed
| File | Action |
|------|--------|
| `src/db/migrations/0004_add_interrupt_ids.sql` | Create |
| `src/db/migrations/meta/0004_snapshot.json` | Create |
| `src/db/migrations/meta/_journal.json` | Update |

---

## Item 2: Frontend cleanup after resume

**Repo:** `Guitar neck UI`
**Branch:** `feature/PR4-agui-cleanup` (21e54f8)

### 2a. `lesson-chat.service.ts` — save `interruptIds: []` after resume

**File:** [`src/app/chat/services/lesson-chat.service.ts`](src/app/chat/services/lesson-chat.service.ts:263)

**Current code (line 263):**
```ts
interruptIds: this._interruptIds.length > 0 ? this._interruptIds : undefined,
```

**Problem:** When `_interruptIds` is empty (after resume completes), sending `undefined` means the SQL upsert `ON CONFLICT DO UPDATE SET ...` does NOT overwrite the previous value. The old interrupt IDs persist in the DB.

**Fix:** Always send `this._interruptIds` (which is `[]` when empty), so the upsert overwrites:
```ts
interruptIds: this._interruptIds,
```

### 2b. `stream-helper.ts` — guard `resume[]` with `waitingForUser`

**File:** [`src/app/chat/services/stream-helper.ts`](src/app/chat/services/stream-helper.ts:66)

**Current code (line 66):**
```ts
resume: state.interruptIds.length > 0 ? [...state.interruptIds] : undefined,
```

**Problem:** `resume[]` is sent when `interruptIds` is non-empty, but doesn't check `waitingForUser`. After the user answers and the interrupt is resolved, `interruptIds` might still be non-empty during the next normal message.

**Fix:** Only include `resume[]` when BOTH `waitingForUser` is true AND `interruptIds` is non-empty:
```ts
resume: state.waitingForUser && state.interruptIds.length > 0 ? [...state.interruptIds] : undefined,
```

### Files changed (frontend)
| File | Change |
|------|--------|
| `src/app/chat/services/lesson-chat.service.ts` | Line 263: send `this._interruptIds` always |
| `src/app/chat/services/stream-helper.ts` | Line 66: add `state.waitingForUser &&` guard |

---

## Item 3: Backend — older lessons fallback with graph `getState()`

**Repo:** `guitar-neck-agent`
**Branch:** `master`

### Context

In [`session.ts`](C:\code\Guitar-neck-app\guitar-neck-agent\src\routes\session.ts:92-121), the GET /state handler has a fallback for older sessions where `interruptIds` wasn't saved. It reads `checkpoint.pending_interrupts` but this field doesn't contain interrupt IDs (it only stores `{ resumable, ns }` without IDs).

### Problem

`pending_interrupts` in the checkpoint JSON stores `PendingInterrupt[]` with `{ resumable: boolean, ns: string[] }` — no `id` field. The interrupt IDs are stored in the task data, accessible through the compiled graph's `getState()` method.

### Solution

Replace the raw checkpoint query with a call using the `PostgresSaver` checkpointer's `getTuple()` method, then extract interrupt IDs from the `checkpoint_writes` table which stores task writes including interrupt data.

**Implementation in `session.ts`:**

```typescript
// Replace lines 95-121 with:
let resolvedInterruptIds = row.interruptIds;
if (row.waitingForUser && !row.interruptIds) {
  try {
    // Use PostgresSaver checkpointer to get checkpoint tuple with task data
    const { getCheckpointer } = await import("../agent.js");
    const cp = await getCheckpointer();
    const tuple = await cp.getTuple({ configurable: { thread_id: threadId } });
    
    if (tuple?.checkpoint) {
      const checkpoint = tuple.checkpoint as any;
      
      // Method 1: Read pending_interrupts if they have IDs
      if (checkpoint.pending_interrupts?.length > 0) {
        const ids = checkpoint.pending_interrupts
          .filter((p: any) => p.id)
          .map((p: any) => p.id);
        if (ids.length > 0) {
          resolvedInterruptIds = ids;
        }
      }
      
      // Method 2: Read from checkpoint_writes for interrupt data
      if (!resolvedInterruptIds) {
        const [writes] = await db.execute<{
          task_id: string;
          channel: string;
          blob: Buffer;
        }[]>(
          sql`
            SELECT task_id, channel, blob
            FROM public.checkpoint_writes
            WHERE thread_id = ${threadId}
              AND checkpoint_id = ${checkpoint.id}
              AND channel = 'interrupt'
            ORDER BY task_id, idx
          `,
        );
        
        if (writes?.length > 0) {
          // Parse interrupt IDs from task writes
          // Each write blob contains the serialized interrupt data
          resolvedInterruptIds = writes.map((w: any) => {
            try {
              // The blob might be a JSON string or Buffer
              const data = typeof w.blob === 'string' 
                ? JSON.parse(w.blob) 
                : JSON.parse(Buffer.from(w.blob).toString());
              return data.id ?? data.interruptId ?? w.task_id;
            } catch {
              return w.task_id; // fallback to task_id
            }
          });
        }
      }
      
      // Method 3: Read from checkpoint channel_values for task outputs
      if (!resolvedInterruptIds && checkpoint.channel_values) {
        // Tasks are stored in channel_values under task-specific keys
        // Look for keys containing task output with interrupt data
        for (const [key, value] of Object.entries(checkpoint.channel_values)) {
          if (key.startsWith('_task_') && typeof value === 'object' && value !== null) {
            const taskData = value as any;
            if (taskData.interrupt?.id || taskData.interruptId) {
              resolvedInterruptIds = [taskData.interrupt?.id ?? taskData.interruptId];
              break;
            }
          }
        }
      }
    }
  } catch {
    // Checkpoint query is best-effort — fall back to empty array
  }
}
```

> **Note:** The exact column names in `checkpoint_writes` may vary. Run `\d checkpoint_writes` on the production DB to verify the schema.

### Files changed (backend)
| File | Change |
|------|--------|
| `src/routes/session.ts` | Lines 92-121: Replace `pending_interrupts` fallback with `getTuple()` + `checkpoint_writes` query |

---

## Item 4: Deployment order fix in `deploy.sh`

**Repo:** `Guitar neck UI`
**Branch:** `feature/PR4-agui-cleanup`

### Current order (problematic)

```mermaid
flowchart LR
    A["1. Build FE"] --> B["2. Upload FE to VPS"]
    B --> C["3. Pull BE, build, migrate, restart, health check"]
    C --> D["4. Verify"]
```

The new frontend (with `useAgUi: true`) goes live BEFORE the backend is updated to support AG-UI. Users hitting the site between step 2 and step 3 get broken chat.

### Fixed order

```mermaid
flowchart LR
    A["1. Build FE"] --> B["2. Pull BE, build, migrate, restart"]
    B --> C["3. Health check BE"]
    C --> D["4. Upload FE to VPS"]
    D --> E["5. Verify"]
```

### Implementation

In [`scripts/deploy.sh`](c:/code/Guitar-neck-app/Guitar neck UI/scripts/deploy.sh), move steps around:

**Before (lines 19-33):**
```bash
# --- Krok 1: Frontend build ---
echo "[1/4] Building frontend..."
npm install && npm run build:prod

# --- Krok 2: Upload frontendu na VPS ---
echo "[2/4] Uploading frontend to VPS..."
ssh ... mkdir -p
scp -r dist/... ${VPS_HOST}:${VPS_FRONTEND_DIR}/
```

**After:**
```bash
# --- Krok 1: Frontend build ---
echo "[1/5] Building frontend..."
npm install && npm run build:prod

# --- Krok 2: Update backend on VPS ---
echo "[2/5] Updating backend on VPS..."
ssh "${VPS_HOST}" bash -s << 'SSH_CMDS'
  set -e
  cd "$BACKEND_DIR"
  git pull origin master
  docker compose build backend
  docker compose run --rm --build migrate
  docker compose up -d --no-deps backend
  docker compose restart caddy
  # Health check before proceeding
  echo "  Waiting for backend to be ready..."
  for i in $(seq 1 10); do
    if curl -fsS http://localhost:3001/api/health > /dev/null 2>&1; then
      echo "  Backend healthy"
      break
    fi
    if [ "$i" -eq 10 ]; then
      echo "  Backend not healthy after 10 attempts"
      exit 1
    fi
    sleep 2
  done
SSH_CMDS

# --- Krok 3: Upload frontend to VPS ---
echo "[3/5] Uploading frontend to VPS..."
ssh "${VPS_HOST}" "mkdir -p ${VPS_FRONTEND_DIR}"
scp -r dist/guitar-neck-ui/browser/* "${VPS_HOST}:${VPS_FRONTEND_DIR}/"

# --- Krok 4: Health check from outside ---
echo "[4/5] Verifying production..."
# ... existing verification code ...

# --- Krok 5: Done ---
```

### Files changed (frontend)
| File | Change |
|------|--------|
| `scripts/deploy.sh` | Reorder: FE upload after BE health check |

---

## Verification: PostgreSQL E2E test

### Scenario 1: Fresh session
1. Start a lesson → wait for pause (interrupt)
2. Refresh the page → `GET /state` returns `interruptIds` with the original ID
3. Answer the lesson question → frontend sends `resume[]` with the original ID
4. Refresh again → `GET /state` returns `waitingForUser: false`, `interruptIds: []`
5. Send a normal message → frontend sends `type: "message"` with NO `resume[]`

### Scenario 2: Older session (checkpoint without interruptIds)
1. Use a session saved before this deployment (checkpoint exists, `session_state.interrupt_ids` is NULL)
2. `GET /state` returns `waitingForUser: true` but `interruptIds` was NULL
3. Fallback reads from checkpoint_writes and returns the correct interrupt ID
4. Frontend can resume the lesson correctly

### Expected results
- `resume[]` is ONLY sent when `waitingForUser === true` AND `interruptIds` is non-empty
- After resume completes, `interruptIds: []` is saved, overwriting old IDs
- Older sessions without saved `interruptIds` still work via checkpoint fallback
- Deployment order ensures backend AG-UI endpoint is live before frontend tries to use it

---

## Commit plan

### Backend (guitar-neck-agent) — on `master`
```
1. feat(db): add interrupt_ids column to session_state (migration 0004)
2. fix(api): read interrupt IDs from checkpoint_writes for older sessions
```

### Frontend (Guitar neck UI) — on `feature/PR4-agui-cleanup`
```
1. fix(lesson): save interruptIds:[] after resume to overwrite old IDs
2. fix(stream): only include resume[] when waitingForUser && ids non-empty
3. fix(deploy): move FE upload after BE health check