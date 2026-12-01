# Plan implementacji — Deploy v0.15.0

**Data:** 2026-11-30
**Branch:** `main` (ostatni commit 2026-10-13)

---

## 🔍 Odkrycie: 3 z 5 rzeczy są już zrobione

Po przejrzeniu kodu okazało się, że **BACKLOG nie był aktualizowany** — P21, P31, P32 są już wdrożone w kodzie:

| Item | BACKLOG | Stan w kodzie |
|------|---------|---------------|
| **P21: Markdown rendering** | OPEN | **DONE** — [`renderMarkdown()`](src/app/chat/services/helpers.ts:10) istnieje, zaimportowana w [`chat.component.ts`](src/app/chat/chat.component.ts:113) jako `renderText`, użyta w template z `[innerHTML]`, style CSS `.markdown-content` obecne |
| **P31: NG0955 track duplicates** | OPEN | **DONE** — wszystkie `@for` w [`pattern-display.component.html`](src/app/pattern-display/pattern-display.component.html) używają `track $index` (linie 13, 20, 40, 46, 62, 68, 76) |
| **P32: NG0956 track identity** | OPEN | **DONE** — chat component używa `track $index` (linie 15, 21, 32) |

**Do zrobienia zostały faktycznie 3 rzeczy + weryfikacja:**

---

## 📋 Rzeczywisty scope

### 1. P33: Favicon 404
**Problem:** `GET /favicon.ico` zwraca 404 na produkcji

**Stan kodu:** `<link rel="icon">` w [`index.html`](src/index.html:7) istnieje, `public/` jest w assets w [`angular.json`](angular.json:28-33). Może działać lokalnie, problem tylko na Cloudflare.

**Do zrobienia:**
- Uruchomić `npm start` i sprawdzić `GET /favicon.ico` lokalnie — czy działa?
- Jeśli lokalnie OK → problem z deployem Cloudflare (wymaga czyszczenia cache)
- Jeśli lokalnie 404 → sprawdzić ścieżkę: `/favicon.ico` vs `favicon.ico`

**Pliki:** [`src/index.html`](src/index.html), [`angular.json`](angular.json)
**Czas:** ~15 min

---

### 2. P35: Przycisk "Wyślij" disabled na starcie lekcji
**Problem:** Po załadowaniu lekcji przycisk "Wyślij" jest disabled

**Stan kodu:** 
- Przycisk: `<button type="submit" [disabled]="chatService.loading()">` w [`chat.component.ts`](src/app/chat/chat.component.ts:43)
- `loading` jest ustawiane `true` w [`processStream()`](src/app/chat/services/chat.service.ts:96) i resetowane `false` w `finally` (linia 176)
- `startLesson()` → `sendRaw()` → `processStream()` — loading jest `true` tylko podczas streamowania AI

**Prawdopodobna przyczyna:** Jeśli `startLesson()` jest wywołane a AI jeszcze nie odpowiedziało, loading = true i button disabled. Po zakończeniu streamowania powinno być OK.

**Do zrobienia:**
- Sprawdzić czy `loading()` jest `false` po zakończeniu `startLesson()`
- Jeśli nie: dodać `this.loading.set(false)` po `startLesson()` przed fetch lesson content

**Pliki:** [`src/app/chat/services/chat.service.ts`](src/app/chat/services/chat.service.ts)
**Czas:** ~30 min

---

### 3. P36: Cursor:pointer w trybie show
**Problem:** W trybie show (nie exercise) kursor zmienia się na `pointer`, ale kliknięcie nic nie robi

**Stan kodu:** 
- `.fretboard__selected` ma `cursor: pointer` w [`freatboard.component.scss`](src/app/freatboard/freatboard.component.scss:155)
- `.fretboard__dot--exercise-hidden` ma `cursor: pointer` (linia 169)
- `(click)` handlery w [`freatboard.component.html`](src/app/freatboard/freatboard.component.html) są bezwarunkowe

**Rozwiązanie:**
- Dodać klasę `.fretboard__dot--non-interactive` z `cursor: default`
- W template: warunkowo dodawać tę klasę gdy `!exerciseMode()`
- Alternatywnie: owinąć `(click)` w `@if (exerciseMode())`

**Pliki:** [`src/app/freatboard/freatboard.component.html`](src/app/freatboard/freatboard.component.html), [`src/app/freatboard/freatboard.component.scss`](src/app/freatboard/freatboard.component.scss)
**Czas:** ~30 min

---

### 4. Weryfikacja: npm test + npm run build:prod
**Problem:** 7 tygodni od ostatniego commita — trzeba potwierdzić że build i testy przechodzą

**Do zrobienia:**
- `npm test` — wszystkie testy jednostkowe
- `npm run build:prod` — build produkcyjny
- Sprawdzić konsolę pod kątem warningów Angular

**Czas:** ~15 min

---

## 📊 Podsumowanie

| # | Co | Czas | Status |
|---|----|------|--------|
| 1 | P33: Favicon — weryfikacja i fix | ~15 min | ⬜ |
| 2 | P35: Przycisk Wyślij — weryfikacja i fix | ~30 min | ⬜ |
| 3 | P36: Cursor:pointer — warunek exerciseMode | ~30 min | ⬜ |
| 4 | npm test + npm run build:prod | ~15 min | ⬜ |
| 5 | Zaktualizować BACKLOG.md (P21, P31, P32 → DONE) | ~5 min | ⬜ |
| **Razem** | | **~1.5h** | |

---

## Kolejność wykonania

1. **Najpierw** `npm test` i `npm run build:prod` — żeby wiedzieć czy w ogóle można deployować
2. P36: cursor:pointer — najprostsza zmiana CSS
3. P35: przycisk Wyślij — sprawdzić loading state
4. P33: favicon — sprawdzić lokalnie i na CF
5. Zaktualizować BACKLOG + CHANGELOG
6. Deploy na Cloudflare