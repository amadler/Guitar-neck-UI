# Debug: Przycisk "Wyślij" zablokowany w lekcji

## Analiza kodu

### Mechanizm `ready` signal

Przycisk "Wyślij" w [`chat.component.ts`](src/app/chat/chat.component.ts:43) jest związany z `chatService.ready()`:
```html
<button type="submit" [disabled]="!chatService.ready()">Wyślij</button>
```

`ready` signal jest zarządzany w [`chat.service.ts`](src/app/chat/services/chat.service.ts):

| Miejsce | Akcja | Linia |
|---------|-------|-------|
| Deklaracja | `readonly ready = signal(false)` | 21 |
| `resetAgent()` | `ready.set(false)` | 50 |
| `startLesson()` — po sukcesie | `ready.set(true)` | 162 |
| `reset()` | `ready.set(false)` | 353 |

### Flow `startLesson()` (linia 126-167)

```
resetAgent() → ready = false
  ↓
fetch(`/assets/lessons/${lessonId}.md`)
  ↓
sendRaw() → processStream() → loading = true → stream → loading = false
  ↓
ready = true   ← TYLKO NA ŚCIEŻCE SUKCESU!
  ↓
catch (err) → ready NIGDY nie ustawione na true ← BUG!
```

### Flow `ngOnInit()` w AppPageComponent (linia 73-89)

```
lessonId = 'interwaly'
  ↓
tryRestoreSession(lessonId)
  ↓
if (!restored) → startLesson(lessonId)   ← NIE AWAITOWANE!
```

## Znalezione problemy

### Problem 1: `tryRestoreSession()` nie ustawia `ready` na `true`

[`tryRestoreSession()`](src/app/chat/services/chat.service.ts:62-89) przywraca stan sesji ale NIGDY nie woła `ready.set(true)`. Jeśli sesja zostanie przywrócona, `startLesson()` nie jest wołane, a `ready` pozostaje `false`.

### Problem 2: `startLesson()` — ścieżka błędów nie ustawia `ready`

W [`startLesson()`](src/app/chat/services/chat.service.ts:163-166), jeśli `fetch` lub `sendRaw` rzuci wyjątek, `ready` pozostaje `false` na zawsze. Przycisk jest trwale zablokowany.

### Problem 3: Brak `await` na `startLesson()` w `ngOnInit`

W [`app-page.component.ts:85`](src/app/app-page/app-page.component.ts:85):
```typescript
this.chatService.startLesson(lessonId);  // brak await!
```
`ngOnInit` nie czeka na zakończenie `startLesson`. To nie powinno blokować przycisku (bo `ready` jest ustawiane wewnątrz `startLesson`), ale może powodować race condition.

### Problem 4: `processStream()` nie resetuje `ready` podczas ładowania

W [`processStream()`](src/app/chat/services/chat.service.ts:176-281), podczas streamowania odpowiedzi AI, `ready` NIE jest ustawiane na `false`. Oznacza to, że przycisk jest enabled podczas gdy AI jeszcze odpowiada. To nie jest bezpośredni błąd (wiadomości są kolejkowane przez `_pendingMessage`), ale może dezorientować użytkownika.

## Pytania do wyjaśnienia

1. Czy lekcja ładuje się poprawnie? (fetch `/assets/lessons/interwaly.md`)
2. Czy to występuje za pierwszym wejściem na lekcję, czy po odświeżeniu?
3. Czy w konsoli są jakieś błędy?
