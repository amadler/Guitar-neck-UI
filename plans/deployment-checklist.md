# Deployment Checklist — Pre-deployment Review

**Data:** 2026-11-30
**Ostatni deploy:** v0.14.0 (2026-10-13)
**Żywa wersja:** https://guitar-neck-ui.madler-andrzej.workers.dev/

---

## Kryteria kwalifikacji do deployu

Zanim wypchniemy kolejną wersję na produkcję, poniższe elementy powinny być sprawdzone lub poprawione. Podział na trzy poziomy:

---

## 🔴 Poziom 1 — Must fix (blokery deployu)

Te rzeczy **bezpośrednio wpływają na用户体验** i powinny być poprawione przed następnym deployem.

### 1. P33: Favicon 404
- **Problem:** `GET /favicon.ico` zwraca 404
- **Ryzyko:** Profesjonalny wygląd — 404 w konsoli przy każdym odświeżeniu
- **Fix:** Sprawdzić `angular.json` — czy `public/` jest w `assets`, dodać `<link>` w `index.html`
- **Pliki:** [`angular.json`](angular.json), [`src/index.html`](src/index.html)
- **Czas:** ~15 minut

### 2. P35: Przycisk "Wyślij" wyłączony przy starcie lekcji
- **Problem:** Po załadowaniu lekcji przycisk "Wyślij" jest disabled
- **Ryzyko:** Użytkownik nie może zadać pytania przed rozpoczęciem ćwiczenia
- **Fix:** Sprawdzić stan `loading()` po `startLesson()`, zresetować do `false`
- **Pliki:** [`src/app/chat/chat.component.html`](src/app/chat/chat.component.html), [`src/app/chat/services/chat.service.ts`](src/app/chat/services/chat.service.ts)
- **Czas:** ~30 minut

### 3. P31 + P32: Angular NG0955/NG0956 warnings
- **Problem:** `@for` loops używają `track` z duplikatami kluczy (NG0955) lub `track by identity` (NG0956)
- **Ryzyko:** Angular ostrzega o nieefektywnym renderowaniu DOM — potencjalne flickerowanie UI, spadek wydajności
- **Fix:** `track $index` tam gdzie kolejność stabilna
- **Pliki:** [`src/app/pattern-display/pattern-display.component.html`](src/app/pattern-display/pattern-display.component.html), [`src/app/chat/chat.component.html`](src/app/chat/chat.component.html)
- **Czas:** ~30 minut

---

## 🟡 Poziom 2 — Should fix (wysoki priorytet)

Te rzeczy **psują doświadczenie** i powinny być zrobione w tej samej kolejce.

### 4. P21: Markdown w wiadomościach AI
- **Problem:** AI wysyła `**bold**` i `` `code` ``, a użytkownik widzi surowe znaczniki
- **Ryzyko:** Treść wygląda jak uszkodzona — obniża zaufanie do nauczyciela AI
- **Fix:** Dodać `renderMarkdown()` w [`helpers.ts`](src/app/chat/services/helpers.ts) + style CSS
- **Plan:** [`plans/p21-markdown-rendering.md`](plans/p21-markdown-rendering.md)
- **Czas:** ~1 godzina

### 5. P22: Wynik ćwiczenia na gryfie
- **Problem:** Po "Sprawdź" wynik jest tylko tekstem w czacie — gryf nie pokazuje poprawnych/pominiętych nut
- **Ryzyko:** Kluczowa funkcja edukacyjna działa połowicznie
- **Fix:** Nowe role markerów (correct/missed/incorrect) + podsumowanie obok gryfu
- **Plan:** [`plans/exercise-result-on-fretboard.md`](plans/exercise-result-on-fretboard.md)
- **Czas:** ~2-3 godziny

### 6. P34: Niejednoznaczne etykiety strun E
- **Problem:** String toggle pokazuje "E string" dla struny 1 i struny 6 — nie do odróżnienia
- **Ryzyko:** Początkujący gitarzysta nie wie którą strunę wyłącza
- **Fix:** `['E (wysokie)', 'B', 'G', 'D', 'A', 'E (niskie)']`
- **Pliki:** [`src/app/string-toggle/string-toggle.component.ts`](src/app/string-toggle/string-toggle.component.ts)
- **Czas:** ~30 minut

### 7. P36: Brak feedbacku przy klikaniu nut w trybie show
- **Problem:** Kursor wskazuje `pointer`, ale kliknięcie nic nie robi
- **Ryzyko:** Myli użytkownika — sugeruje interaktywność która nie istnieje
- **Fix:** Usunąć `cursor: pointer` gdy `!exerciseMode` lub dodać tooltip
- **Pliki:** [`src/app/freatboard/freatboard.component.html`](src/app/freatboard/freatboard.component.html)
- **Czas:** ~30 minut

### 8. P20: enabledStrings — brak walidacji w selectNote i UI
- **Problem:** Można kliknąć nutę na wyłączonej strunie w exercise mode
- **Ryzyko:** Błędne działanie ćwiczeń — użytkownik dostaje wynik za kliknięcie niedostępnej nuty
- **Fix:** Dodać check `enabledStrings` w [`ExerciseService.selectNote()`](src/app/domain/exercise.service.ts) i `isPhysicalPositionInRange()`
- **Plan:** [`plans/p20-enabledstrings-validation.md`](plans/p20-enabledstrings-validation.md)
- **Czas:** ~1 godzina

---

## 🟢 Poziom 3 — Should check (walidacja przed deployem)

### 9. Build & Test — weryfikacja
- **Obecny stan:** Ostatni znany sukces: `38 files / 345 tests passed`, `tsc clean`, `build:prod success` (2026-10-13)
- **Przed deployem:** Uruchomić `npm test` i `npm run build:prod` — potwierdzić że nadal przechodzi
- **Ryzyko:** Kod mógł ulec zmianie od października (brak commitów = niskie ryzyko, ale trzeba zweryfikować)

### 10. Konsola — brak błędów
- Sprawdzić czy Angular dev tools / production build nie emituje błędów runtime
- Uwaga na warningi `NG0955` i `NG0956`

### 11. Sprawdzić czy `/app` ładuje się dla niezalogowanego użytkownika
- Obecnie authGuard chroni `/app` — użytkownik musi być zalogowany
- Czy to zamierzone? P23 (direct entry bez rejestracji) jest OPEN

### 12. Zgodność z backendem
- Backend (`guitar-neck-agent`) — czy endpointy są żywe i odpowiadają?
- `GET /api/me` — auth guard polega na tym
- `POST /api/chat` — streaming NDJSON

---

## 📋 Podsumowanie — minimalny scope na najbliższy deploy

### Wariant A: "Quick fix" (~3 godziny)
1. P33: Favicon 404
2. P35: Przycisk "Wyślij" disabled
3. P31+P32: Angular track warnings
4. P34: Etykiety strun E
5. P36: Brak feedbacku kliknięć
6. Uruchomić `npm test` + `npm run build:prod`

### Wariant B: "UX poprawiony" (~6-8 godzin)
Wszystko z wariantu A plus:
7. P21: Markdown rendering
8. P20: enabledStrings validation
9. P22: Wynik ćwiczenia na gryfie (jeśli czas pozwoli)

### Wariant C: "Pełny przegląd" (~2 dni)
Wszystko z wariantu B plus:
10. P23: Wejście do gryfu z home bez rejestracji
11. P24: Ujednolicenie języka na polski
12. P25: Czytelność markerów
13. P30: Mobile redesign (największy scope)