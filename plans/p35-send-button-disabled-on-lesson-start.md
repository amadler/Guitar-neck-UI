# P35: Przycisk "Wyślij" wyłączony przy starcie lekcji

## Analiza problemu

### Obecne zachowanie

1. Użytkownik klika lekcję na stronie głównej → przekierowanie do `/app?lesson=...`
2. [`AppPageComponent.ngOnInit()`](src/app/app-page/app-page.component.ts:65) wywołuje [`ChatService.startLesson()`](src/app/chat/services/chat.service.ts:120)
3. [`startLesson()`](src/app/chat/services/chat.service.ts:120) ładuje treść lekcji z assets, a następnie wywołuje [`sendRaw()`](src/app/chat/services/chat.service.ts:277) → [`processStream()`](src/app/chat/services/chat.service.ts:167)
4. [`processStream()`](src/app/chat/services/chat.service.ts:172) ustawia `this.loading.set(true)`
5. Przycisk "Wyślij" w [`chat.component.ts`](src/app/chat/chat.component.ts:43) jest związany: `[disabled]="chatService.loading()"`
6. `loading` wraca do `false` dopiero w [`finally`](src/app/chat/services/chat.service.ts:260) po zakończeniu strumienia odpowiedzi agenta

**Efekt:** Przycisk "Wyślij" jest disabled przez cały czas ładowania lekcji + generowania wstępnej odpowiedzi przez agenta (kilka sekund). Użytkownik nie może zadać pytania przed rozpoczęciem ćwiczenia.

### Przepływ danych

```mermaid
sequenceDiagram
    participant U as User
    participant C as ChatComponent
    participant S as ChatService
    participant A as Agent API

    U->>C: Kliknij lekcję
    C->>S: startLesson(lessonId)
    S->>S: resetAgent()
    S->>S: fetch(lesson.md)
    S->>S: sendRaw(lessonContent)
    S->>S: loading.set(true)
    S->>A: stream(lessonContent)
    Note over S: Button disabled during this time
    A-->>S: tokens, commands, done
    S->>S: loading.set(false)
    Note over S: Button enabled now
    U->>C: User can finally type
```

## Rozwiązanie

### Założenia

1. Przycisk "Wyślij" powinien być enabled od momentu załadowania treści lekcji (przed zakończeniem odpowiedzi agenta)
2. Jeśli użytkownik wyśle wiadomość podczas gdy agent jeszcze odpowiada, wiadomość powinna zostać zakolejkowana i wysłana automatycznie po zakończeniu bieżącego strumienia
3. `loading` signal pozostaje do celów wizualnych (wskaźnik ładowania w UI), ale nie blokuje przycisku wysyłania

### Zmiany

#### 1. `ChatService` — nowy signal `ready`

Dodać publiczny signal `ready`, który wskazuje czy czat jest gotowy do przyjmowania wiadomości od użytkownika.

- **Stan początkowy:** `false`
- **Ustawiany na `true`:** w [`startLesson()`](src/app/chat/services/chat.service.ts:120), po załadowaniu treści lekcji i wywołaniu `sendRaw()`
- **Ustawiany na `false`:** w [`resetAgent()`](src/app/chat/services/chat.service.ts:38) i [`reset()`](src/app/chat/services/chat.service.ts:320)

#### 2. `ChatService` — mechanizm kolejkowania wiadomości

Dodać prostą kolejkę (`_pendingMessage: string | null`), która przechowuje wiadomość wysłaną podczas `loading === true`.

- W [`send()`](src/app/chat/services/chat.service.ts:264): jeśli `loading()` jest `true`, zapisz wiadomość do `_pendingMessage` i zakończ (zamiast cichego `return` przez `processStream`)
- W [`processStream()`](src/app/chat/services/chat.service.ts:167) w bloku `finally`: po `this.loading.set(false)`, sprawdź `_pendingMessage` — jeśli nie jest null, wyślij ją przez `processStream()`

#### 3. `ChatComponent` — zmiana warunku disabled

W [`chat.component.ts`](src/app/chat/chat.component.ts:43) zmienić:

```html
<!-- Before: -->
<button type="submit" [disabled]="chatService.loading()">Wyślij</button>

<!-- After: -->
<button type="submit" [disabled]="!chatService.ready()">Wyślij</button>
```

### Diagram sekwencji po zmianie

```mermaid
sequenceDiagram
    participant U as User
    participant C as ChatComponent
    participant S as ChatService
    participant A as Agent API

    U->>C: Kliknij lekcję
    C->>S: startLesson(lessonId)
    S->>S: resetAgent(), ready.set(false)
    S->>S: fetch(lesson.md)
    S->>S: sendRaw(lessonContent)
    S->>S: loading.set(true), ready.set(true)
    Note over U,C: Button enabled NOW
    U->>C: User types & clicks "Wyślij"
    C->>S: send("pytanie")
    S->>S: loading=true → queue message
    Note over S: Message queued
    A-->>S: tokens, commands, done
    S->>S: loading.set(false)
    S->>S: dequeue → processStream("pytanie")
    S->>S: loading.set(true)
    A-->>S: response
    S->>S: loading.set(false)
```

### Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/app/chat/services/chat.service.ts` | Dodać `ready` signal, `_pendingMessage` queue, logikę kolejkowania w `send()`, dequeue w `finally` `processStream()` |
| `src/app/chat/chat.component.ts` | Zmienić `[disabled]="chatService.loading()"` → `[disabled]="!chatService.ready()"` |
| `src/app/chat/services/chat.service.spec.ts` | Dodać testy dla `ready` signal i mechanizmu kolejkowania |

### Szczegóły implementacji

#### `chat.service.ts` — zmiany

```typescript
// Nowy signal
readonly ready = signal(false);

// Nowe pole
private _pendingMessage: string | null = null;

// W resetAgent() i reset() — dodać:
this.ready.set(false);

// W startLesson() — po sendRaw() dodać:
this.ready.set(true);

// W send() — zmienić:
async send(userMessage: string): Promise<void> {
    if (!userMessage.trim()) return;
    if (this.loading()) {
        this._pendingMessage = userMessage;
        return;
    }
    await this.processStream(userMessage, {
        showUserInput: true,
        showAssistantOutput: true,
    });
}

// W processStream() — w finally dodać:
finally {
    this.loading.set(false);
    const pending = this._pendingMessage;
    this._pendingMessage = null;
    if (pending) {
        await this.processStream(pending, {
            showUserInput: true,
            showAssistantOutput: true,
        });
    }
}
```

Uwaga: `processStream` jest `private` i wywołuje się rekurencyjnie przez `finally` — to bezpieczne, ponieważ `loading` jest `false` przed sprawdzeniem kolejki, więc nowe wywołanie `processStream` ustawi `loading` ponownie na `true`.

#### `chat.component.ts` — zmiana

```diff
- <button type="submit" [disabled]="chatService.loading()">Wyślij</button>
+ <button type="submit" [disabled]="!chatService.ready()">Wyślij</button>
```

### Testy

1. **`ready` signal po `startLesson()`** — sprawdzić że `ready()` jest `true` po wywołaniu `startLesson()`
2. **`ready` signal po `reset()` / `resetAgent()`** — sprawdzić że `ready()` jest `false`
3. **Kolejkowanie podczas ładowania** — ustawić `loading.set(true)`, wywołać `send("test")`, sprawdzić że `_pendingMessage` jest ustawiony
4. **Dequeue po zakończeniu ładowania** — ustawić `_pendingMessage`, wywołać `processStream` który zakończy się `done`, sprawdzić że wiadomość z kolejki została wysłana
5. **Istniejące testy** — upewnić się że wszystkie przechodzą bez zmian

### Edge cases

- **Kliknięcie "Wyślij" przed `startLesson()`** — `ready()` jest `false`, przycisk disabled — OK
- **Wysłanie wiadomości podczas gdy inna jest w kolejce** — `_pendingMessage` jest nadpisywany (tylko ostatnia wiadomość jest przechowywana) — akceptowalne dla MVP
- **Wysłanie pustej wiadomości** — `send()` sprawdza `!userMessage.trim()` — OK bez zmian
- **Rekurencja `processStream` → `finally` → `processStream`** — bezpieczne, bo `loading` jest `false` przed sprawdzeniem kolejki, a nowe wywołanie `processStream` ustawia `loading` na `true`

## Kolejność implementacji

1. Dodać `ready` signal i `_pendingMessage` w `ChatService`
2. Zaktualizować `resetAgent()` i `reset()` — resetować `ready`
3. Zaktualizować `startLesson()` — ustawić `ready = true` po `sendRaw()`
4. Zaktualizować `send()` — kolejkowanie gdy `loading()`
5. Zaktualizować `processStream()` — dequeue w `finally`
6. Zmienić warunek disabled w `chat.component.ts`
7. Dodać/zaktualizować testy
8. `npm test` — weryfikacja

## Groomed: 2026-12-02

- BACKLOG.md entry: P35
- Consistency check: ✅ No conflicts found
- Groomed by: plan-grooming skill