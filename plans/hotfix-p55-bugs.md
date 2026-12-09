# Hotfix: 4 błędy po P55 (Thread Separation)

**Stan:** Plan (2026-12-09)
**Źródło:** Testy użytkownika po wdrożeniu P55

---

## Bug 1 (P1): Lekcja przejmuje czat z nagłówka

**Problem:** `AppPageComponent.ngAfterViewInit` dla `action=show-pattern|intervals|compare` nie woła `chatService.setActiveService(null)`. `_activeOverride` pozostaje `LessonChatService` po lekcji. Auto-select w `ChatService` nie działa, bo `_activeOverride` nie jest null.

**Fix:** Dodać `chatService.setActiveService(null)` w gałęziach `show-pattern`, `show-intervals`, `compare`.

**Plik:** [`app-page.component.ts:96-109`](../src/app/app-page/app-page.component.ts)

## Bug 2 (P1): Free Chat nie wykonuje poleceń na gryfie

**Problem:** `FreeChatService.send()` przekazuje `undefined` jako `onDomainCommand`. Backend może zwrócić `domain-command` (np. "pokaż D-dur"), ale komenda nie trafia do `DomainService`.

**Fix:** Dodać `(command) => this.domainService.execute(command)` jako `onDomainCommand`.

**Plik:** [`free-chat.service.ts:64-77`](../src/app/chat/services/free-chat.service.ts)

## Bug 3 (P1): `_waitingForUser` nie jest synchronizowany po interrupt

**Problem:** `streamState` getter kopiuje `this._waitingForUser` (primitive boolean). `processStream` modyfikuje `state.waitingForUser`, ale `this._waitingForUser` pozostaje niezmienione. Kolejne `send()` czyta starą wartość.

**Fix:** Dodać callback `onInterrupt?: (waiting: boolean) => void` do `processStream`. `LessonChatService` przekazuje `(w) => this._waitingForUser = w`.

**Pliki:** [`stream-helper.ts`](../src/app/chat/services/stream-helper.ts), [`lesson-chat.service.ts`](../src/app/chat/services/lesson-chat.service.ts)

## Bug 4 (P2): Free Chat historia nie wraca po odświeżeniu

**Problem:** Auto-select w `ChatService` ustawia `_activeOverride = freeChatService` ale nie woła `freeChatService.startOrResume()`. Thread istnieje w BE ale nie jest przywracany.

**Fix:** W `ChatService` efekcie, po auto-wyborze FreeChatService, wywołać `freeChatService.startOrResume()` (fire-and-forget, idempotent).

**Plik:** [`chat.service.ts:23-36`](../src/app/chat/services/chat.service.ts)

---

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| [`src/app/app-page/app-page.component.ts`](../src/app/app-page/app-page.component.ts) | Bug 1 — dodać `setActiveService(null)` w tool mode |
| [`src/app/chat/services/free-chat.service.ts`](../src/app/chat/services/free-chat.service.ts) | Bug 2 — dodać `onDomainCommand` z `domainService.execute()` |
| [`src/app/chat/services/stream-helper.ts`](../src/app/chat/services/stream-helper.ts) | Bug 3 — dodać `onInterrupt` callback |
| [`src/app/chat/services/lesson-chat.service.ts`](../src/app/chat/services/lesson-chat.service.ts) | Bug 3 — przekazać `onInterrupt` do `processStream` |
| [`src/app/chat/services/chat.service.ts`](../src/app/chat/services/chat.service.ts) | Bug 4 — wywołać `startOrResume()` przy auto-wyborze |