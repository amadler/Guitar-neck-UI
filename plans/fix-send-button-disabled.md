# Plan naprawy: Przycisk "Wyślij" zablokowany w lekcji

## Diagnoza

Przeanalizowałem kod i znalazłem **dwie główne przyczyny** oraz **jedną dodatkową nieścisłość**.

---

## 🔴 Problem 1 (GŁÓWNY): `tryRestoreSession()` nie ustawia `ready` na `true`

**Plik:** [`src/app/chat/services/chat.service.ts`](src/app/chat/services/chat.service.ts)

**Opis:**
Gdy użytkownik wchodzi na lekcję, [`AppPageComponent.ngOnInit()`](src/app/app-page/app-page.component.ts:73-89) najpierw próbuje przywrócić poprzednią sesję:

```typescript
const restored = await this.chatService.tryRestoreSession(lessonId);
if (!restored) {
  this.chatService.startLesson(lessonId);  // ← tylko jeśli NIE przywrócono
}
```

Jeśli sesja została zapisana (np. użytkownik już był na tej lekcji i odświeżył stronę), `tryRestoreSession()` zwraca `true`, a `startLesson()` **NIE jest wołane**.

Problem: [`tryRestoreSession()`](src/app/chat/services/chat.service.ts:62-89) przywraca stan (wiadomości, `_lessonMode`, `_waitingForUser`) ale **NIGDY nie woła `ready.set(true)`**. Signal `ready` pozostaje `false` (wartość początkowa z linii 21).

**Efekt:** Przycisk "Wyślij" jest trwale zablokowany po odświeżeniu lekcji.

**Naprawa:** Dodać `this.ready.set(true)` na końcu `tryRestoreSession()` (przed `return true`).

---

## 🔴 Problem 2: `startLesson()` — ścieżka błędów nie odblokowuje przycisku

**Plik:** [`src/app/chat/services/chat.service.ts`](src/app/chat/services/chat.service.ts:163-166)

**Opis:**
W `startLesson()`, jeśli `fetch` lekcji lub `sendRaw` rzuci wyjątek, kod wchodzi w catch:

```typescript
} catch (err) {
  const msg = err instanceof Error ? err.message : 'Nieznany błąd';
  this.messages.set([{ role: 'assistant', text: `❌ Nie udało się załadować lekcji ...` }]);
  // ← ready NIGDY nie ustawione na true!
}
```

`ready` pozostaje `false` na zawsze. Nawet jeśli błąd był chwilowy (np. network glitch), przycisk pozostanie zablokowany.

**Naprawa:** Dodać `this.ready.set(true)` w catch block — użytkownik powinien móc spróbować ponownie nawet po błędzie.

---

## 🟡 Problem 3 (dodatkowy): `startLesson()` nie jest awaitowane w `ngOnInit`

**Plik:** [`src/app/app-page/app-page.component.ts:85`](src/app/app-page/app-page.component.ts:85)

```typescript
this.chatService.startLesson(lessonId);  // brak await!
```

`ngOnInit` nie czeka na zakończenie `startLesson`. To nie blokuje przycisku (bo `ready` jest ustawiane wewnątrz), ale może powodować subtelne race condition — np. jeśli inny kod sprawdza `ready()` zaraz po `ngOnInit`, może dostać `false` zanim lekcja się załaduje.

**Naprawa:** Dodać `await`.

---

## 🟡 Problem 4 (kosmetyczny): `processStream()` nie wyłącza `ready` podczas streamowania

**Plik:** [`src/app/chat/services/chat.service.ts:176-281`](src/app/chat/services/chat.service.ts:176-281)

Podczas gdy AI odpowiada, `ready` pozostaje `true`. Przycisk jest enabled. Jeśli użytkownik kliknie "Wyślij" podczas streamowania, wiadomość jest kolejkowana w `_pendingMessage` i wysłana po zakończeniu. To działa, ale może być mylące — użytkownik może myśleć, że wiadomość poszła, podczas gdy tak naprawdę czeka w kolejce.

To nie jest błąd krytyczny, ale warto rozważyć UX poprawkę.

---

## Plan naprawy

| # | Co | Gdzie | Ryzyko |
|---|----|-------|--------|
| 1 | Dodać `this.ready.set(true)` w `tryRestoreSession()` przed `return true` | [`chat.service.ts:88`](src/app/chat/services/chat.service.ts:88) | Niskie — tylko dodanie brakującego seta |
| 2 | Dodać `this.ready.set(true)` w catch block `startLesson()` | [`chat.service.ts:165`](src/app/chat/services/chat.service.ts:165) | Niskie — odblokowanie przycisku po błędzie |
| 3 | Dodać `await` przed `this.chatService.startLesson(lessonId)` | [`app-page.component.ts:85`](src/app/app-page/app-page.component.ts:85) | Niskie — lepsza synchronizacja |
| 4 | Opcjonalnie: wyłączać `ready` podczas streamowania i włączać po `done` | [`chat.service.ts:176-281`](src/app/chat/services/chat.service.ts:176-281) | Średnie — zmiana UX, może wymagać testów |

## Testy

- [`chat.service.spec.ts:108-124`](src/app/chat/services/chat.service.spec.ts:108-124) — istnieje test "should be true after startLesson"
- Należy dodać test: "should be true after tryRestoreSession"
- Należy dodać test: "should be true after startLesson with fetch error"
