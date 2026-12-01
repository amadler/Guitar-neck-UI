# P41: Utrata stanu lekcji po refreshie — Plan implementacji

**Status:** Plan
**Data:** 2026-12-01
**Priorytet:** CRITICAL
**Źródło:** [`plans/qa-crash-test-report-phase2.md`](plans/qa-crash-test-report-phase2.md) — F1

---

## 1. Problem

Po odświeżeniu strony `/app?lesson=interwaly`:

1. **`DomainState` ginie** — przechowywany w `signal<DomainState>` w `DomainService`, resetowany do `DEFAULT_DOMAIN_STATE`
2. **Historia czatu ginie** — `signal<ChatMessage[]>` w `ChatService`, resetowana do `[]`
3. **Thread ID jest generowany od nowa** — `crypto.randomUUID()` w `ChatService.resetAgent()`
4. **Stan ćwiczenia ginie** — `exerciseMode`, `exerciseTask`, `selectedNotes` są częścią `DomainState`
5. **UI pokazuje znak `|`** — bo `loading()` jest `true` lub stan jest niespójny

## 2. Decyzje architektoniczne

### 2.1 Cel: Pełna rekonstrukcja (A)

Po refreshu użytkownik wraca dokładnie do miejsca, w którym był:
- Historia rozmowy w czacie
- Stan gryfu (pattern, rootNote, fretRange, markery)
- Aktywne ćwiczenie (exerciseMode, exerciseTask, selectedNotes)
- Stan agenta (threadId, _waitingForUser, _lessonId)

### 2.2 Mechanizm: Backend persistence (baza danych)

Stan jest przechowywany w bazie PostgreSQL, a nie w localStorage. Powody:
- Działa po wylogowaniu/zalogowaniu
- Działa na innym urządzeniu
- Backend już ma tabelę `chat_threads` — rozszerzamy ją
- Dane w bazie są niezależne od transportu (NDJSON → SDK w przyszłości)

### 2.3 Zależność z DeepAgents SDK

DeepAgents SDK (`@langchain/angular`) ma wbudowane:
- Thread persistence i reconnection
- `stream.messages` — automatyczna historia wiadomości
- `stream.values` — custom state dla DomainState

**Jednak SDK nie rozwiązuje P41 w pełni:**
- DomainState to nasz domenowy stan, nie stan agenta
- Nawet z SDK musimy sami persistować DomainState gdzieś (stream.values lub baza)
- SDK zmienia TRANSPORT (NDJSON → SDK streams), ale DANE (DomainState, messages) pozostają

**Konsekwencja dla przyszłej migracji:**
- Tabela `session_state` przechowuje DANE domenowe — będzie potrzebna niezależnie od SDK
- SDK może zastąpić mechanizm zapisu/odczytu (endpointy → stream.values), ale nie strukturę danych
- Przy migracji na SDK: przepisać warstwę transportu, zostawić dane w `session_state`

---

## 3. Co trzeba zrobić

### Faza 1: Backend — nowa tabela i endpointy

#### 1.1 Nowa schema Drizzle: `session_state`

Plik: `guitar-neck-agent/src/db/schema/session_state.ts`

```typescript
import { pgTable, uuid, varchar, jsonb, timestamp, foreignKey } from "drizzle-orm/pg-core";
import { users } from "./users.js";
import { chatThreads } from "./chat_threads.js";

export const sessionState = pgTable("session_state", {
  threadId: uuid("thread_id")
    .primaryKey()
    .references(() => chatThreads.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  domainState: jsonb("domain_state").notNull(),
  messages: jsonb("messages").notNull(),
  lessonId: varchar("lesson_id", { length: 255 }),
  waitingForUser: jsonb("waiting_for_user"), // boolean
  exerciseId: varchar("exercise_id", { length: 255 }),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type SessionState = typeof sessionState.$inferSelect;
export type NewSessionState = typeof sessionState.$inferInsert;
```

#### 1.2 Eksport w `index.ts`

Dodać `sessionState` do `guitar-neck-agent/src/db/schema/index.ts`

#### 1.3 Migracja Drizzle

```bash
cd guitar-neck-agent
npx drizzle-kit generate --name add_session_state
npx drizzle-kit migrate
```

#### 1.4 Nowe endpointy

Plik: `guitar-neck-agent/src/routes/session.ts`

```typescript
import { Router } from "express";
import { requireAuth } from "../auth/middleware.js";
import { db } from "../db/client.js";
import { sessionState } from "../db/schema/session_state.js";
import { eq } from "drizzle-orm";

export const sessionRouter = Router();

// GET /api/chat/threads/:id/state — odczytaj zapisany stan
sessionRouter.get("/threads/:id/state", requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const threadId = req.params.id;

  const [row] = await db
    .select()
    .from(sessionState)
    .where(eq(sessionState.threadId, threadId))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "No saved state for this thread" });
    return;
  }

  if (row.userId !== userId) {
    res.status(403).json({ error: "Thread does not belong to this user" });
    return;
  }

  res.json({
    domainState: row.domainState,
    messages: row.messages,
    lessonId: row.lessonId,
    waitingForUser: row.waitingForUser,
    exerciseId: row.exerciseId,
  });
});

// PUT /api/chat/threads/:id/state — zapisz snapshot stanu
sessionRouter.put("/threads/:id/state", requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const threadId = req.params.id;
  const { domainState, messages, lessonId, waitingForUser, exerciseId } = req.body;

  await db
    .insert(sessionState)
    .values({
      threadId,
      userId,
      domainState,
      messages,
      lessonId,
      waitingForUser,
      exerciseId,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: sessionState.threadId,
      set: {
        domainState,
        messages,
        lessonId,
        waitingForUser,
        exerciseId,
        updatedAt: new Date(),
      },
    });

  res.json({ success: true });
});
```

#### 1.5 Rejestracja routera w `index.ts`

Dodać `app.use("/api/chat", sessionRouter);` obok istniejącego `chatRouter`.

#### 1.6 Auto-zapis w `POST /api/chat`

Po zakończeniu streamingu (w `finally` bloku), zapisać stan do `session_state`:
- `domainState` — już przychodzi w request body
- `messages` — backend nie ma ich, ale frontend wyśle przy save
- `lessonId` — z `chatThreads` lub request body
- `waitingForUser` — z `stream.interrupted`
- `exerciseId` — z ostatniego `start-exercise` commanda

**Uwaga:** Backend nie przechowuje całej tablicy messages — to robi frontend. Backend zapisuje to co dostanie od frontendu w PUT.

### Faza 2: Frontend — SessionStateService

#### 2.1 Nowy serwis

Plik: `src/app/services/session-state.service.ts`

```typescript
@Injectable({ providedIn: 'root' })
export class SessionStateService {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  async saveSession(
    threadId: string,
    state: {
      domainState: DomainState;
      messages: ChatMessage[];
      lessonId?: string;
      waitingForUser?: boolean;
      exerciseId?: string;
    },
  ): Promise<void> {
    await firstValueFrom(
      this.http.put(`${this.baseUrl}/api/chat/threads/${threadId}/state`, state)
    );
  }

  async loadSession(threadId: string): Promise<{
    domainState: DomainState;
    messages: ChatMessage[];
    lessonId?: string;
    waitingForUser?: boolean;
    exerciseId?: string;
  } | null> {
    try {
      const res = await firstValueFrom(
        this.http.get<...>(`${this.baseUrl}/api/chat/threads/${threadId}/state`)
      );
      return res;
    } catch {
      return null;
    }
  }

  async clearSession(threadId: string): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${this.baseUrl}/api/chat/threads/${threadId}/state`)
    );
  }
}
```

#### 2.2 Modyfikacja ChatService

W `ChatService`:

1. **Nowa metoda `saveState()`** — wywoływana po każdej zmianie stanu:
   - Po każdym `messages.set()`
   - Po każdym `domainService.execute()` (przez `effect` lub callback)
   - Z debounce (2s) — nie przy każdym tokenie

2. **Nowa metoda `restoreSession(threadId)`**:
   - Woła `SessionStateService.loadSession(threadId)`
   - Jeśli jest saved state:
     - Odtwarza `messages.set(saved.messages)`
     - Odtwarza `_threadId = threadId`
     - Odtwarza `_lessonId`, `_waitingForUser`, `_exerciseId`
     - Odtwarza `DomainState` przez `domainService` (bezpośrednie ustawienie sygnału)
   - Jeśli nie ma: normalny start lekcji

3. **Modyfikacja `startLesson()`**:
   - Sprawdza czy istnieje saved state dla tego `lessonId`
   - Jeśli tak → `restoreSession()`
   - Jeśli nie → normalny start

4. **Modyfikacja `resetAgent()` i `reset()`**:
   - Czyści saved state na backendzie

#### 2.3 Modyfikacja AppPageComponent

W `ngOnInit()`:

```typescript
ngOnInit(): void {
  const lessonId = this.route.snapshot.queryParamMap.get('lesson');
  if (lessonId) {
    const lesson = this.lessonRegistry.getLesson(lessonId);
    if (lesson) {
      this.domainService.execute({ type: 'set-ai-mode', enabled: true });
      
      // Próba odtworzenia sesji
      const restored = await this.chatService.tryRestoreSession(lessonId);
      if (!restored) {
        // Brak saved state — normalny start lekcji
        this.chatService.startLesson(lessonId);
      }
    }
  }
}
```

#### 2.4 Testy

- `SessionStateService` — mock HTTP, testy save/load/clear
- `ChatService` — test restoreSession z poprawnym stanem, test z brakującym stanem
- `AppPageComponent` — test z `?lesson=` + saved state

---

## 4. Kolejność implementacji

```
Faza 1 (Backend):
  [1] Schema + migracja
  [2] Endpoint GET /api/chat/threads/:id/state
  [3] Endpoint PUT /api/chat/threads/:id/state
  [4] Rejestracja routera
  [5] Testy backendowe

Faza 2 (Frontend):
  [6] SessionStateService
  [7] Modyfikacja ChatService (save + restore)
  [8] Modyfikacja AppPageComponent
  [9] Testy frontendowe

Faza 3 (Weryfikacja):
  [10] npm run build
  [11] npm test
  [12] Manualny test: refresh podczas lekcji
  [13] Manualny test: wyloguj/zaloguj
```

---

## 5. Pliki do zmiany

### Backend (guitar-neck-agent)

| Plik | Zmiana |
|------|--------|
| `src/db/schema/session_state.ts` | NOWY — schema Drizzle |
| `src/db/schema/index.ts` | Dodać export sessionState |
| `src/routes/session.ts` | NOWY — endpointy GET/PUT |
| `src/index.ts` | Rejestracja sessionRouter |
| `src/routes/chat.ts` | Opcjonalny auto-zapis po streamingu |

### Frontend (guitar-neck-ui)

| Plik | Zmiana |
|------|--------|
| `src/app/services/session-state.service.ts` | NOWY — serwis HTTP |
| `src/app/chat/services/chat.service.ts` | saveState(), restoreSession(), modyfikacja startLesson() |
| `src/app/app-page/app-page.component.ts` | Próba restore przed startLesson |
| `src/app/chat/services/chat.service.spec.ts` | Testy restoreSession |
| `src/app/services/session-state.service.spec.ts` | NOWY — testy serwisu |

---

## 6. Zależność z DeepAgents SDK

```
                    ┌──────────────────┐
                    │  session_state   │
                    │  (tabela w DB)   │
                    └────────┬─────────┘
                             │
              ┌──────────────┴──────────────┐
              │                             │
              ▼                             ▼
    ┌──────────────────┐    ┌──────────────────┐
    │  NDJSON transport │    │  SDK transport   │
    │  (obecnie)       │    │  (przyszłość)    │
    │  POST /api/chat  │    │  @langchain/     │
    │  + PUT /state    │    │  angular streams │
    └──────────────────┘    └──────────────────┘
              │                             │
              └──────────────┬──────────────┘
                             ▼
                    ┌──────────────────┐
                    │  DomainState +   │
                    │  ChatMessage[]   │
                    │  (DANE, nie      │
                    │   transport)     │
                    └──────────────────┘
```

**Kluczowa zasada:** `session_state` przechowuje DANE, nie transport. Gdy przyjdzie czas na SDK:
- Endpointy `GET/PUT /api/chat/threads/:id/state` mogą być zastąpione przez `stream.values`
- Ale struktura danych (`DomainState`, `ChatMessage[]`) w bazie pozostaje
- SDK odczyta DomainState z `stream.values` zamiast z endpointu, ale źródło danych to wciąż `session_state`

---

## Groomed: 2026-12-01

- BACKLOG.md entry: P41 (Utrata stanu lekcji po refreshie)
- Consistency check: ✅ — brak konfliktów z ADR-ami i innymi planami
- Groomed by: plan-grooming skill