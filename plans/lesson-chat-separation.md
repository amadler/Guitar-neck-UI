# Plan: Rozdzielenie lekcji i swobodnego czatu (Thread Separation)

**Stan:** Groomed (2026-12-09)
**Źródło:** Grilling session + testy użytkownika (2 błędy CRITICAL)
**Powiązane:** ADR 0011, ADR 0010, ADR 0006

---

## Problem

Dwa błędy krytyczne:

1. **Kontekst lekcji wycieka do narzędzi i swobodnego czatu** — po wyjściu z lekcji przez logo i wejściu w Skale/Interwały/Compare/Asystent AI, lekcja nadal jest aktywna w tle. Asystent odpowiada w kontekście lekcji, a nie aktualnego narzędzia.

2. **Przycisk „Wyślij" zablokowany po odświeżeniu `/app`** — `ready` nigdy nie jest ustawiane na `true` po wejściu przez `action=ai-mode` lub bez parametrów.

**Przyczyna fundamentalna:** `ChatService` jest singletonem z jednym zestawem stanu (`_lessonMode`, `_threadId`, `messages`). Wszystkie wejścia współdzielą ten sam kontekst.

---

## Rozwiązanie

### 1. Dwa osobne serwisy konwersacji

`ChatService` zostaje podzielony na dwa serwisy, każdy z własnym `threadId`, własnymi `messages` i własnym stanem:

```
ChatService (abstrakcja / fasada)
├── FreeChatService    — thread + messages dla swobodnej rozmowy
└── LessonChatService  — thread + messages + lessonId + exerciseId dla lekcji
```

Oba implementują wspólny interfejs:
```typescript
interface ConversationService {
  readonly messages: Signal<ChatMessage[]>;
  readonly loading: Signal<boolean>;
  readonly ready: Signal<boolean>;
  send(userMessage: string): Promise<void>;
  reset(): void;
}
```

### 2. Trzy stany nawigacji

| Wejście | `aiModeEnabled` | Który serwis aktywny | Zachowanie |
|---------|----------------|----------------------|------------|
| `action=show-pattern\|intervals\|compare` | `false` | Żaden (czat ukryty) | Toolbox steruje gryfem. Oba serwisy zachowują stan w pamięci. |
| `action=ai-mode` | `true` | `FreeChatService` | `startOrResume()` — jeśli istnieje saved state w BE, przywraca; jeśli nie, tworzy nowy thread. |
| Kliknięcie „Czat AI" w headerze | toggle | `FreeChatService` | Przełącza widoczność. Nie zmienia threada. |
| `?lesson=lessonId` | `true` | `LessonChatService` | `tryRestoreSession()` — jeśli saved state istnieje, przywraca; jeśli nie, `startLesson()`. |

### 3. Fix dla przycisku „Wyślij"

- Usunąć `[disabled]="!chatService.ready()"` z buttona w [`chat.component.ts:43`](../src/app/chat/chat.component.ts)
- Zastąpić `[disabled]="!query.trim()"` — blokada tylko przy pustym polu
- Kolejkowanie (`_pendingMessage`) już istnieje w [`chat.service.ts:290-293`](../src/app/chat/services/chat.service.ts)
- `ready` zostaje jako sygnał do UI („Inicjalizowanie..."), ale nie blokuje wysyłki

### 4. Free Chat — nowy thread + persist

`FreeChatService.startOrResume()`:
1. Szuka w BE istniejącego threada dla Free Chat (np. po `lessonId=null`)
2. Jeśli istnieje → `loadSession(threadId)` → przywraca messages
3. Jeśli nie → `crypto.randomUUID()` → nowy thread, puste messages
4. `ready.set(true)`

`FreeChatService.reset()` — czyszczenie na żądanie:
1. Alert: „Czy na pewno chcesz wyczyścić historię rozmowy? Stracisz cały dotychczasowy kontekst."
2. `clearSession(oldThreadId)` w BE
3. Nowy `threadId = crypto.randomUUID()`
4. `messages.set([])`

### 5. Zamrożenie lekcji przy wyjściu do narzędzi

Gdy użytkownik wychodzi z lekcji do narzędzi (klika logo → landing → `action=show-pattern`):

1. `LessonChatService` zapisuje stan do BE (`persistState()`)
2. Stan w pamięci **zostaje** (szybki powrót)
3. `aiModeEnabled=false` → czat ukryty
4. Przy powrocie do lekcji: `aiModeEnabled=true` → `LessonChatService` ma dalej swoje messages w pamięci

Gdy użytkownik wychodzi z lekcji i wchodzi w inną lekcję:
1. Zapis obecnej lekcji do BE
2. `LessonChatService.reset()` — czyści pamięć
3. Nowa lekcja — `tryRestoreSession()` lub `startLesson()`

### 6. Zmiany w backendzie

- `session_state` już obsługuje `lessonId` (nullable)
- Free Chat zapisuje z `lessonId=null`
- Potrzebny endpoint do znalezienia Free Chat threada: `GET /api/chat/threads/free-chat` (lub query param)

---

## Pliki do zmiany

### Frontend

| Plik | Zmiana |
|------|--------|
| [`src/app/chat/services/chat.service.ts`](../src/app/chat/services/chat.service.ts) | Podzielić na `FreeChatService` i `LessonChatService` + fasada `ChatService` |
| [`src/app/chat/chat.component.ts`](../src/app/chat/chat.component.ts) | Usunąć `ready` z `[disabled]`, dodać `[disabled]="!query.trim()"`, dodać przycisk „Wyczyść czat" |
| [`src/app/app-page/app-page.component.ts`](../src/app/app-page/app-page.component.ts) | `ngAfterViewInit` — `action=ai-mode` woła `freeChatService.startOrResume()` zamiast tylko `set-ai-mode` |
| [`src/app/app-page/app-page.component.html`](../src/app/app-page/app-page.component.html) | Opcjonalnie: dostosować layout pod Free Chat vs Lesson |
| [`src/app/header/header.component.ts`](../src/app/header/header.component.ts) | `toggleAiMode()` — przełącza widoczność Free Chata, nie zmienia threada |
| [`src/app/landing-page/landing-page.component.ts`](../src/app/landing-page/landing-page.component.ts) | Zmienić `interwaly` → `intervals` (nazwa lekcji) |
| [`src/app/services/session-state.service.ts`](../src/app/services/session-state.service.ts) | Dodać `findFreeChatThread(): Promise<string|null>` |

### Backend (guitar-neck-agent)

| Plik | Zmiana |
|------|--------|
| `src/routes/session.ts` | Dodać endpoint `GET /api/chat/threads/free-chat` — znajdź ostatni Free Chat thread |

---

## Przepływy (sekwencje)

### Tool → AI → Tool

```
User enters action=show-pattern
  → AppPage.ngAfterViewInit: toolbox.submit() [C-dur]
  → aiModeEnabled=false, chat hidden
  → FreeChatService: stan w pamięci (jeśli istnieje)
  → LessonChatService: stan w pamięci (jeśli istnieje)

User clicks "Czat AI" in header
  → Header.toggleAiMode(): aiModeEnabled=true
  → FreeChatService.startOrResume(): pokazuje istniejący thread lub nowy
  → FreeChat widzi domainState = C-dur

User asks "co to za dźwięki?"
  → FreeChatService.send("co to za dźwięki?")
  → AI odpowiada o C-dur

User clicks "Czat AI" again
  → aiModeEnabled=false, chat hidden
  → FreeChatService zachowuje stan w pamięci

User clicks "Czat AI" again
  → aiModeEnabled=true
  → FreeChatService pokazuje ten sam thread (historia nietknięta)
```

### Lesson → Tool → Lesson

```
User enters ?lesson=intervals
  → LessonChatService.tryRestoreSession() → nie ma → startLesson()
  → Lekcja aktywna, AI pokazuje interwały od A

User clicks logo → landing page
  → LessonChatService.persistState() [zapis do BE]
  → Stan w pamięci zostaje

User clicks "Skale i akordy" (action=show-pattern)
  → aiModeEnabled=false, chat hidden
  → LessonChatService: stan w pamięci

User selects G-dur
  → Gryf pokazuje G-dur

User clicks "Czat AI"
  → FreeChatService.startOrResume() → pokazuje Free Chat thread
  → FreeChat widzi domainState = G-dur

User navigates back: ?lesson=intervals
  → LessonChatService.tryRestoreSession() → istnieje → przywraca
  → Lekcja kontynuuje się od miejsca przerwania
```

---

## Groomed: 2026-12-09

- BACKLOG.md entry: P55
- Consistency check: ✅ (zgodne z ADR 0006, ADR 0010, ADR 0011)
- Groomed by: plan-grooming skill

---

## Kryteria akceptacji

1. **GIVEN** aktywna lekcja **WHEN** użytkownik wchodzi w `action=show-pattern` **THEN** czat znika, gryf pokazuje C-dur, lekcja nie wpływa na odpowiedzi
2. **GIVEN** aktywna lekcja **WHEN** użytkownik wchodzi w `action=ai-mode` **THEN** czat pokazuje Free Chat (nie lekcję), asystent nie wspomina o lekcji
3. **GIVEN** `/app` bez parametrów **WHEN** użytkownik wpisuje pytanie i klika Enter **THEN** wiadomość się wysyła (przycisk nie jest zablokowany)
4. **GIVEN** aktywny Free Chat **WHEN** użytkownik klika „Wyczyść czat" **THEN** pojawia się alert, po potwierdzeniu czat jest pusty
5. **GIVEN** przerwana lekcja **WHEN** użytkownik wraca przez `?lesson=intervals` **THEN** lekcja kontynuuje się od miejsca przerwania
6. **GIVEN** aktywny Free Chat **WHEN** użytkownik chowa i pokazuje czat przez header **THEN** historia rozmowy jest zachowana