# ADR 0011: Thread Separation — Rozdzielenie Free Chat i Lesson

**Status:** Proposed (2026-12-09)
**Context:** P## (nowy) — Wyciek kontekstu lekcji do narzędzi i swobodnego czatu (CRITICAL)

---

## Decision

Rozdzielić `ChatService` na dwa niezależne serwisy konwersacji — `FreeChatService` i `LessonChatService` — każdy z własnym `threadId`, własnymi `messages` i własnym stanem wewnętrznym.

## Context

Obecnie `ChatService` jest pojedynczym serwisem (singleton `providedIn: 'root'`) który zarządza:

- `messages: Signal<ChatMessage[]>` — historia rozmowy
- `_threadId: string` — identyfikator wątku
- `_lessonMode: boolean` — czy lekcja jest aktywna
- `_lessonId: string | null` — ID aktywnej lekcji
- `_exerciseId: string | null` — ID aktywnego ćwiczenia
- `_waitingForUser: boolean` — czy agent czeka na użytkownika

Wszystkie wejścia (`action=show-pattern`, `action=ai-mode`, `?lesson=`) współdzielą ten sam stan. Gdy użytkownik wychodzi z lekcji i wchodzi w narzędzie lub swobodny czat, kontekst lekcji nadal istnieje w pamięci. AI odpowiada w kontekście lekcji, a nie aktualnego narzędzia.

Dodatkowo, `action=ai-mode` nie inicjalizuje poprawnie chatu — `ready` pozostaje `false`, blokując przycisk „Wyślij".

### Alternatywy rozważone

#### 1. Jeden serwis z przełączaniem kontekstu

`ChatService` trzyma oba zestawy stanu w osobnych polach (`lessonMessages`, `freeChatMessages`, `lessonThreadId`, `freeChatThreadId`) i przełącza między nimi.

- **Pros:** Mniej klas, mniej plików.
- **Cons:** Serwis rośnie, odpowiedzialność się miesza. Każda metoda musi sprawdzać `_activeMode`. Łatwo o przypadkowe skrzyżowanie stanów.
- **Verdict:** Odrzucone — ryzyko dalszych bugów.

#### 2. Jeden serwis, stan w routerze

Stan chatu jest przechowywany w parametrach routingu lub w serwisie nawigacji.

- **Pros:** Stan znika automatycznie przy nawigacji.
- **Cons:** Nie skaluje się do wielu wiadomości. Trudno persistować. Utrudnia przywracanie sesji.
- **Verdict:** Odrzucone — niepraktyczne dla długich rozmów.

#### 3. Osobne serwisy + fasada (wybrane)

`FreeChatService` i `LessonChatService` implementują wspólny interfejs `ConversationService`. `ChatComponent` otrzymuje odpowiedni serwis przez wstrzyknięcie lub przez `AppPageComponent`.

- **Pros:** Pełna separacja stanów. Każdy serwis ma jasną odpowiedzialność. Łatwe testowanie. Możliwość dodania kolejnych typów konwersacji w przyszłości.
- **Cons:** Więcej plików. Konieczność przełączania aktywnego serwisu w `ChatComponent`.

## Konsekwencje

1. **Nowe serwisy:**
   - `FreeChatService` — `startOrResume()`, `reset()`, `send()`, `messages`, `loading`, `ready`
   - `LessonChatService` — `tryRestoreSession()`, `startLesson()`, `reset()`, `send()`, `messages`, `loading`, `ready`
   - `ChatService` (stary) → fasada lub usunięty

2. **Backend:** `session_state` już wspiera `lessonId=null` — Free Chat zapisuje z `lessonId=null`. Nowy endpoint `GET /api/chat/threads/free-chat` do znalezienia ostatniego Free Chat threada.

3. **ChatComponent:** Modyfikacja — zamiast `chatService` wstrzykuje odpowiedni serwis zależnie od trybu. Przycisk „Wyślij" przestaje być blokowany przez `ready`.

4. **HeaderComponent:** `toggleAiMode()` przełącza tylko `aiModeEnabled` — nie resetuje Free Chata. `ChatComponent` decyduje który serwis pokazać.

5. **AppPageComponent:** `ngAfterViewInit` — `action=ai-mode` woła `freeChatService.startOrResume()`.

## Relationship do ADR 0010

ADR 0010 wprowadził `session_state` tabelę i mechanizm zapisu/przywracania stanu lekcji. Niniejszy ADR rozszerza ten mechanizm na Free Chat:

- Free Chat używa tej samej tabeli `session_state` z `lessonId=null`
- `tryRestoreSession()` pozostaje w `LessonChatService`
- `startOrResume()` w `FreeChatService` używa `sessionState.findFreeChatThread()` + `loadSession()`

## Pliki zmienione

| Plik | Zmiana |
|------|--------|
| [`src/app/chat/services/chat.service.ts`](../src/app/chat/services/chat.service.ts) | Podzielony na `FreeChatService` i `LessonChatService` |
| [`src/app/chat/services/free-chat.service.ts`](../src/app/chat/services/free-chat.service.ts) | NOWY — FreeChatService |
| [`src/app/chat/services/lesson-chat.service.ts`](../src/app/chat/services/lesson-chat.service.ts) | NOWY — LessonChatService |
| [`src/app/chat/chat.component.ts`](../src/app/chat/chat.component.ts) | Wstrzykuje odpowiedni serwis, usuwa `ready` z blokady buttona |
| [`src/app/app-page/app-page.component.ts`](../src/app/app-page/app-page.component.ts) | `action=ai-mode` woła `freeChatService.startOrResume()` |
| [`src/app/header/header.component.ts`](../src/app/header/header.component.ts) | `toggleAiMode()` bez zmian |
| [`src/app/services/session-state.service.ts`](../src/app/services/session-state.service.ts) | Dodaje `findFreeChatThread()` |
| `src/routes/session.ts` (backend) | Dodaje `GET /api/chat/threads/free-chat` |