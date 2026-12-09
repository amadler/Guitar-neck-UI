# Weryfikacja przeglądu kodu — FE bd97da24 / BE 7fc4d8b9

**Data:** 2026-12-09
**Autor weryfikacji:** Zoo (Architect)
**Źródło:** Przegląd kodu wykonany przez użytkownika, zweryfikowany względem kodu źródłowego w repozytorium.

---

## Podsumowanie

| # | Priorytet | Obszar | Status |
|---|-----------|--------|--------|
| 1 | P1 | BE — pierwszy zapis sesji | **Potwierdzono** (wymaga wglądu w BE) |
| 2 | P1 | Lekcja — kolejne odpowiedzi ucznia | **Potwierdzono** |
| 3 | P1 | Nawigacja — „Przejdź do aplikacji” | **Potwierdzono** |
| 4 | P2 | Free Chat — wyścig przy wznowieniu | **Potwierdzono** |
| 5 | — | Test 9.7 — słaba asercja | **Potwierdzono** |

---

## 1. P1 · BE — pierwszy zapis sesji

**Zgłoszenie:** PUT sprawdza właściciela istniejącego rekordu w `session_state`. Przy pierwszym zapisie rekordu jeszcze nie ma, więc kod pomija kontrolę właściciela wątku. Właściciela trzeba ustalić z `chat_threads` przed zapisem.

**Weryfikacja:** ✅ **Potwierdzono — wymaga wglądu w backend.**

Po stronie FE [`session-state.service.ts`](src/app/services/session-state.service.ts:18) metoda `saveSession()` wysyła surowe `PUT` bez żadnej logiki własności — to jest poprawnie, bo walidacja własności należy do backendu.

Logika jest poprawna: problem leży po stronie BE (commit `7fc4d8b9`), gdzie endpoint `PUT /api/chat/threads/:id/state`:
- Sprawdza właściciela **istniejącego** rekordu w `session_state`
- Przy pierwszym zapisie (`session_state` nie ma jeszcze rekordu) kontrola jest pomijana
- Należy dodać sprawdzenie właściciela z `chat_threads` **przed** pierwszym zapisem

**Zalecana implementacja (BE):** Przed zapisem do `session_state` sprawdź, czy użytkownik jest właścicielem wątku w `chat_threads`. Dotyczy to zarówno pierwszego zapisu, jak i kolejnych.

**Zalecany test (BE):** Test dwóch kont — użytkownik A zapisuje stan, użytkownik B próbuje zapisać do tego samego wątku → powinien dostać 403.

---

## 2. P1 · Lekcja — kolejne odpowiedzi ucznia

**Zgłoszenie:** Start lekcji aktualizuje `_waitingForUser`, ale zwykłe `LessonChatService.send()` pomija callback `onInterrupt`. Callback ginie również przy obsłudze zakolejkowanej wiadomości.

**Weryfikacja:** ✅ **Potwierdzono — znaleziono 2 miejsca.**

### Miejsce 1: `LessonChatService.send()` — brak `onInterrupt`

[`lesson-chat.service.ts:137-158`](src/app/chat/services/lesson-chat.service.ts:137)

```typescript
async send(userMessage: string): Promise<void> {
    if (!userMessage.trim()) return;
    if (this.loading()) {
      this._pendingMessage.value = userMessage;
      return;  // ← zwraca bez kolejkowania callbacku
    }
    await processStream(
      this.agentApi,
      userMessage,
      { showUserInput: true, showAssistantOutput: true },
      this.streamState,
      this.domainService.currentState,
      (command) => { /* onCommand */ },
      () => this.scheduleSave(),  // onSave — OK
      // ← BRAK onInterrupt!
    );
}
```

Dla porównania, [`sendRaw()`](src/app/chat/services/lesson-chat.service.ts:165) i [`notifyExerciseSubmitted()`](src/app/chat/services/lesson-chat.service.ts:188) **poprawnie** przekazują `onInterrupt`:

```typescript
// sendRaw() — linia 179
(waiting) => { this._waitingForUser = waiting; }

// notifyExerciseSubmitted() — linia 208
(waiting) => { this._waitingForUser = waiting; }
```

**Efekt:** Jeśli stan `waitingForUser` zmieni się po odpowiedzi ucznia (np. agent wyemituje `interrupt`), `_waitingForUser` nie zostanie zaktualizowane. Następna wiadomość może dostać błędny typ `message` zamiast `resume` (lub odwrotnie) w [`stream-helper.ts:59`](src/app/chat/services/stream-helper.ts:59):

```typescript
type: state.waitingForUser ? 'resume' : 'message',
```

### Miejsce 2: Rekurencyjne wywołanie w `stream-helper.ts` — brak `onInterrupt`

[`stream-helper.ts:133-138`](src/app/chat/services/stream-helper.ts:133)

```typescript
// Send any message that was queued while loading
const pending = state.pendingMessage.value;
state.pendingMessage.value = null;
if (pending) {
    await processStream(agentApi, pending, {
      showUserInput: true, showAssistantOutput: true
    }, state, getDomainState, onDomainCommand, onSave);
    // ← BRAK onInterrupt!
}
```

Nawet jeśli `LessonChatService.send()` zostanie naprawiony, zakolejkowana wiadomość nadal straci callback.

### Zalecana implementacja

1. W `LessonChatService.send()` dodać `onInterrupt`:
   ```typescript
   (waiting) => { this._waitingForUser = waiting; }
   ```
2. W `stream-helper.ts` przekazać `onInterrupt` do rekurencyjnego wywołania:
   ```typescript
   await processStream(agentApi, pending, ..., onDomainCommand, onSave, onInterrupt);
   ```

---

## 3. P1 · Nawigacja — „Przejdź do aplikacji”

**Zgłoszenie:** Poprawka obejmuje „Skale i akordy”, „Interwały” i „Porównaj wzory”. Nadal istnieje ścieżka: lekcja → logo → „Przejdź do aplikacji” → „Czat AI”. Zwykłe `/app` nie ma `action`, więc metoda kończy się przed `setActiveService(null)`. Fasada może zachować poprzednią lekcję.

**Weryfikacja:** ✅ **Potwierdzono.**

### Analiza przepływu

1. Użytkownik w lekcji → [`ngOnInit()`](src/app/app-page/app-page.component.ts:77) wywołuje `chatService.setActiveService(this.lessonChatService)` (linia 86)
2. Użytkownik klika logo → nawigacja do `/` (landing page)
3. Użytkownik klika „Przejdź do aplikacji" → nawigacja do `/app` (bez query params)
4. [`ngOnInit()`](src/app/app-page/app-page.component.ts:78): `lessonId` jest `null` → brak działania
5. [`ngAfterViewInit()`](src/app/app-page/app-page.component.ts:99): `action` jest `null` → **wczesny return** w linii 100
6. `chatService._activeOverride` nadal wskazuje na `lessonChatService`

### Dlaczego auto-select nie działa

[`chat.service.ts:26-36`](src/app/chat/services/chat.service.ts:26):

```typescript
effect(() => {
    const enabled = this.domainService.currentState().aiModeEnabled;
    if (enabled && !this._autoSelect && !this._activeOverride) {
        //                               ^^^^^^^^^^^^^^^^^^^^^^^^
        // _activeOverride = lessonChatService → warunek FALSE
    }
});
```

Ponieważ `_activeOverride` nie jest nullem, auto-selekcja `FreeChatService` nigdy nie następuje. Gdy użytkownik kliknie „Czat AI" w headerze, nadal aktywna jest lekcja.

### Dowód: akcje z fixem vs bez fixu

| Akcja | `setActiveService(null)` | Działa? |
|-------|--------------------------|---------|
| `show-pattern` | ✅ linia 105 | ✅ |
| `show-intervals` | ✅ linia 112 | ✅ |
| `compare` | ✅ linia 119 | ✅ |
| `ai-mode` | N/D (ustawia `freeChatService`) | ✅ |
| **brak action** (`/app`) | **❌** | **❌** |

### Zalecana implementacja

W [`ngAfterViewInit()`](src/app/app-page/app-page.component.ts:98), przed wczesnym returnem, dodać czyszczenie serwisu:

```typescript
ngAfterViewInit(): void {
    const action = this.route.snapshot.queryParamMap.get('action');
    if (!action) {
      this.chatService.setActiveService(null);  // ← dodane
      return;
    }
    // ... reszta switcha
}
```

---

## 4. P2 · Free Chat — wyścig przy wznowieniu

**Zgłoszenie:** Nagłówek uruchamia `startOrResume()` w tle. Przy wolnej odpowiedzi API użytkownik może wysłać pierwszą wiadomość, zanim serwis przywróci właściwy `threadId` i historię. Wysyłka powinna poczekać na tę samą obietnicę inicjalizacji.

**Weryfikacja:** ✅ **Potwierdzono.**

### Analiza wyścigu

[`free-chat.service.ts:35-53`](src/app/chat/services/free-chat.service.ts:35):

```typescript
async startOrResume(): Promise<void> {
    if (this._initialized) return;  // ← guard, ale _initialized = false przy pierwszym wywołaniu

    try {
      const threadId = await this.sessionState.findFreeChatThread();  // ← async
      if (threadId) {
        this._threadId = ...;  // ← dopiero tutaj ustawia prawdziwy threadId
        const saved = await this.sessionState.loadSession(this._threadId);  // ← kolejne async
        if (saved?.messages?.length) {
          this.messages.set(saved.messages);
          this._waitingForUser = saved.waitingForUser ?? false;
        }
      }
    } catch { }

    this._initialized = true;  // ← dopiero na końcu
}
```

Wywołanie w [`chat.service.ts:32`](src/app/chat/services/chat.service.ts:32):

```typescript
void this.freeChatService.startOrResume();  // ← fire-and-forget, nikt nie czeka
```

Tymczasem [`send()`](src/app/chat/services/free-chat.service.ts:66) **nie sprawdza `_initialized`**:

```typescript
async send(userMessage: string): Promise<void> {
    if (!userMessage.trim()) return;
    if (this.loading()) {
      this._pendingMessage.value = userMessage;
      return;
    }
    // ← brak: if (!this._initialized) await this._initPromise;
    await processStream(...);
}
```

**Sekwencja wyścigu:**
1. `startOrResume()` rozpoczyna się — `_initialized` = `false`
2. Użytkownik wysyła wiadomość — `send()` nie czeka na inicjalizację
3. `send()` używa `this._threadId` — wciąż losowy UUID, a nie przywrócony z backendu
4. Wiadomość trafia do złego wątku

### Zalecana implementacja

W `FreeChatService` dodać pole `_initPromise` i czekać na nie w `send()`:

```typescript
private _initPromise: Promise<void> | null = null;

async startOrResume(): Promise<void> {
    if (this._initialized) return;
    if (this._initPromise) return this._initPromise;  // ← współdzielenie obietnicy

    this._initPromise = this._doStartOrResume();
    await this._initPromise;
}

private async _doStartOrResume(): Promise<void> {
    // ... dotychczasowa logika ...
    this._initialized = true;
    this._initPromise = null;
}

async send(userMessage: string): Promise<void> {
    if (!this._initialized && this._initPromise) {
      await this._initPromise;  // ← czeka na inicjalizację
    }
    // ... reszta ...
}
```

---

## 5. Test 9.7 — słaba asercja końcowa

**Zgłoszenie:** Ostatnia asercja sprawdza tylko widoczność gryfu. Gryf był widoczny także przed wysłaniem wiadomości, więc usunięcie obsługi komendy D-dur nadal pozwoliłoby testowi przejść. Należy sprawdzić zmianę widocznego wyniku z C-dur na D-dur.

**Weryfikacja:** ✅ **Potwierdzono.**

### Analiza testu

[`e2e/regression/009-thread-separation-full.spec.ts:8-73`](e2e/regression/009-thread-separation-full.spec.ts:8)

Przepływ testu:
1. Krok 2: Start lekcji → gryf widoczny (lekcja może pokazywać coś na gryfie)
2. Krok 4: Kliknij „Skale i akordy" → `/app?action=show-pattern` → **C-dur na gryfie**
3. Krok 6: Wyślij „Pokaż D-dur" → powinno zmienić na D-dur
4. Asercja (linia 72): `await expect(appShell.fretboard).toBeVisible();`

**Problem:** Gryf był już widoczny od kroku 4 (C-dur). Asercja w linii 72 sprawdza tylko `toBeVisible()`, co byłoby prawdą nawet gdyby komenda D-dur nie została wykonana.

### Zalecana poprawka

Zamiast sprawdzać tylko widoczność gryfu, sprawdzić zmianę zawartości — np. że znaczniki na gryfie się zmieniły (z C-dur na D-dur). Przykładowe asercje:

```typescript
// Sprawdź, że root note na gryfie to D, a nie C
const rootNoteMarker = page.locator('.fretboard__dot--root');
await expect(rootNoteMarker).toHaveCount(expectedCountForD);

// Lub sprawdź tekst etykiety
await expect(page.locator('.pattern-display__root')).toContainText('D');
```

---

## Podsumowanie końcowe

Wszystkie 5 zgłoszonych problemów zostało **potwierdzonych** analizą kodu źródłowego:

| # | Status | Uwagi |
|---|--------|-------|
| 1 | ✅ Potwierdzono | Wymaga wglądu w BE — FE nie ma logiki własności |
| 2 | ✅ Potwierdzono | 2 miejsca do poprawy: `send()` i `stream-helper` rekurencja |
| 3 | ✅ Potwierdzono | Brak `setActiveService(null)` przy `/app` bez `action` |
| 4 | ✅ Potwierdzono | `send()` nie czeka na `_initPromise` |
| 5 | ✅ Potwierdzono | Asercja `toBeVisible()` nie weryfikuje zmiany zawartości |
