# Analiza: Findings z testowania vs BACKLOG/plany

**Data:** 2026-12-01
**Cel:** Zweryfikowanie zgłoszonych issues względem istniejących planów, BACKLOG.md i stanu kodu.

---

## Legenda

| Symbol | Znaczenie |
|--------|-----------|
| ✅ DONE | Zrobione, zamknięte w BACKLOG |
| 🔄 DONE (niespójność) | Zrobione w kodzie, ale BACKLOG nieaktualny |
| ⏳ OPEN | Zaplanowane, czeka na implementację |
| 🆕 NOWE | Nie ma w żadnym planie — nowe znalezisko |
| ❓ DO DECYZJI | Wymaga decyzji UX/product |
| 🐛 BUG | Błąd — coś nie działa zgodnie z implementacją |

---

## 1. `/app`

### 1.1 Fretboard / interwały — Brak kolorowania dla `#`

**Status: ✅ DONE (P39) — ale wymaga re-weryfikacji**

P39 (CHROMA_MAP enharmonic equivalents) został zaimplementowany i wmergowany do `master`. Kod w [`note-utils.ts`](src/app/shared/note-utils.ts:17-35) zawiera wszystkie brakujące wpisy: `E#`, `B#`, podwójne krzyżyki (`C##`–`B##`), podwójne bemole (`Cbb`–`Bbb`).

**Jeśli problem nadal występuje**, przyczyna leży gdzie indziej niż w `CHROMA_MAP`:
- Możliwe, że Tonal.js zwraca nuty w formacie którego `CHROMA_MAP` nie obsługuje (np. małe litery, inna notacja)
- Możliwe, że problem jest w `intervalBetween()` lub w przypisywaniu klas CSS w [`FretboardDisplayService`](src/app/services/fretboard-display.service.ts)
- Możliwe, że to regression po merge'u P39

**Rekomendacja:** Odtworzyć przypadek (np. C# dur, F# dur) i sprawdzić konsolę/debug — czy `noteToChroma()` zwraca -1 dla którejś nuty. Jeśli nie, problem jest w warstwie CSS, nie w chroma map.

---

### 1.2 Metronom — nie pasuje do ekranu

**Status: 🆕 NOWE — decyzja robocza: ukryć**

Nie ma tego w żadnym planie. Metronom istnieje od v0.5.0 i był projektowany jako samodzielne narzędzie. W obecnym kontekście `/app` faktycznie nie ma jasnego zastosowania.

**Rekomendacja:** Dodać do BACKLOG jako nowy item: "Ukryć metronom — nie usuwać kodu, dodać flagę/funkcję ukrywającą kontener w DOM."

---

### 1.3 Puste miejsce obok metronomu

**Status: 🆕 NOWE**

Po wejściu do aplikacji obszar obok metronomu pozostaje pusty. To może być artefakt layoutu po dodaniu metronomu.

**Rekomendacja:** Sprawdzić layout — albo nie renderować pustego kontenera, albo zagospodarować przestrzeń. Dodać do BACKLOG.

---

### 1.4 `sentence-toolbox` — Shape / Cowboy chords

**Status: 🆕 NOWE**

Niekompletna lista cowboy/open chords. Osobny temat: wizualizacja barre chords na gryfie/diagramie.

**Rekomendacja:** Dodać do BACKLOG jako nowy item. Wymaga:
- Audytu obecnych kształtów w [`guitar-shapes.ts`](src/app/shared/model/guitar-shapes.ts)
- Ustalenia pełnej listy open chords
- Implementacji brakujących kształtów
- Osobnego tematu: design wizualizacji barre

---

### 1.5 `Practice ideas` — redundancja z Lesson Mode

**Status: 🆕 NOWE — ❓ DO DECYZJI**

Sekcja `PracticePrompts` istnieje od v0.5.0. Z Lesson Mode faktycznie może być redundantna.

**Rekomendacja:** Decyzja UX/product:
- Usunąć
- Zostawić jako szybkie sugestie (niezależne od lekcji)
- Włączyć treść do lekcji/praktyki

Na razie nie ruszać.

---

### 1.6 Markery inne niż interval colors — słaby wygląd

**Status: ⏳ OPEN — P25**

P25 (Czytelność markerów i dostępność legendy) jest w BACKLOG jako OPEN. Obejmuje:
- Kontrast neutralnych kropek
- Tooltip z nazwą nuty i interwału
- Redundantne kodowanie (kształt/obwódka)
- Sticky legendę

**Uwaga:** P36 (cursor pointer tylko w exercise mode) jest DONE — to część tego samego obszaru.

**Rekomendacja:** P25 pozostaje w BACKLOG, czeka na implementację.

---

### 1.7 `.bottom-panel__scale-info` — chaos

**Status: 🆕 NOWE / ❓ DO DECYZJI**

Nie ma dedykowanego itemu w BACKLOG. Problem jest sygnalizowany w UX audit (Problem 9 — lekcja jako sekwencja) ale dotyczy też widoku `/app`.

**Rekomendacja:** Wymaga osobnej analizy UX:
- Co powinno być stale widoczne
- Co zależy od trybu
- Co robić gdy brak aktywnej skali/akordu
- Dodać do BACKLOG jako nowy item po analizie

---

### 1.8 Brak przejścia z `/app` do lekcji

**Status: 🆕 NOWE + 🐛 BUG**

Obecny flow: `/app` → strona główna → lekcja. Brak bezpośredniego wejścia.

**Dodatkowy bug:** Po wejściu do lekcji `.bottom-panel__scale-info` może zachować wartości z wcześniejszego stanu `/app`. To jest błąd — stan widoku nie jest czyszczony przy przejściu.

**Rekomendacja:** 
- Dodać przycisk/nawigację z `/app` do lekcji
- Fix: czyścić `.bottom-panel__scale-info` przy starcie lekcji
- Dodać do BACKLOG

---

## 2. `/app?lesson`

### 2.1 Pusty `.bottom-panel__scale-info`

**Status: 🐛 BUG (powiązane z 1.7)**

Gdy chat/lekcja pokazuje treść niezwiązaną ze skalą/akordem/compare mode, panel pozostaje pusty.

**Rekomendacja:** To samo co 1.7 — wymaga analizy UX i decyzji o architekturze bottom panelu. Tymczasowo: ukrywać panel gdy brak treści.

---

### 2.2 Przycisk `Sprawdź` — nie wyróżnia się

**Status: ⏳ OPEN — P26 (częściowo)**

P26 (Lekcja jako sekwencja) obejmuje redesign UI lekcji, w tym CTA. Ale sam przycisk `Sprawdź` jako primary action nie ma dedykowanego itemu.

**Rekomendacja:** Dodać do BACKLOG jako osobny, mały item: "Styling przycisku Sprawdź jako primary CTA" — lub uwzględnić w P26.

---

### 2.3 Utrata stanu po refreshu

**Status: 🆕 NOWE (było w QA raporcie jako F1 — CRITICAL, ale NIE DODANE DO BACKLOG)**

Raport QA Phase 2 (F1) opisuje to jako **CRITICAL** — po odświeżeniu strony lekcji stan jest tracony. Nie ma tego w BACKLOG jako P-item.

**Rekomendacja:** Dodać do BACKLOG jako nowy item (P41 lub wyższy) — priorytet CRITICAL. Wymaga:
- Analizy co persystować (conversation state vs exercise state vs tool/view state)
- Implementacji zapisu/odtwarzania stanu (localStorage lub backend)
- Testów resilience

---

## 3. Strona główna

### 3.1 `.features__grid` wymaga logowania

**Status: ⏳ OPEN — P23 (częściowo)**

P23 (Bezpośrednie wejście do gryfu ze strony głównej) jest OPEN i adresuje brak bezrejestracyjnego CTA. Ale konkretny problem — że linki w `.features__grid` kierują przez auth — to dodatkowy szczegół.

**Rekomendacja:** W ramach P23:
- Sprawdzić routing/guards dla linków z landing page
- Upewnić się że `?action=show-pattern` działa bez auth
- Dodać do opisu P23 jeśli nie jest już uwzględnione

---

## 4. `/forgot-password`

### 4.1 Brak potwierdzenia wysłania maila

**Status: ✅ DONE (P40) — ale ❓ DO SPRAWDZENIA**

Kod w [`forgot-password.component.html`](src/app/auth/forgot-password/forgot-password.component.html:5-17) pokazuje success panel z ✅ Link został wysłany + instrukcje. Backend zawsze zwraca 200 (brak enumeracji emaili).

**Jeśli użytkownik nie widzi potwierdzenia**, możliwe przyczyny:
- Błąd backendu (nie zwraca 200)
- Błąd frontendu (catch w [`onSubmit()`](src/app/auth/forgot-password/forgot-password.component.ts:21-33) wyświetla error)
- Problem z network (timeout)

**Rekomendacja:** Sprawdzić konsolę/network przy wysyłaniu formularza. Jeśli backend zwraca błąd, to jest to problem BE, nie FE.

---

### 4.2 Dwie ścieżki zmiany hasła

**Status: ✅ DONE (P40) — ❓ DO DECYZJI**

Obie ścieżki zostały celowo zaimplementowane:
- `/change-password` — dedykowana strona (guarded) dla świadomej zmiany hasła
- Settings → sekcja "Zmień hasło" — szybka zmiana w kontekście ustawień

**Rekomendacja:** Decyzja UX:
- Zostawić obie (różne konteksty)
- Połączyć w jedną (usunąć z Settings, zostawić `/change-password`)
- Zostawić ale ujednolicić UX

---

## 5. Okno czatu / AI UI

### 5.1 `Wyczyść widok` jako link/chip

**Status: 🆕 NOWE**

Akcja `Wyczyść widok` pojawia się w outputcie modelu jako klikalna sugestia (action tag). To nie powinno być automatycznie renderowane.

**Rekomendacja:** Dodać do BACKLOG. Wymaga rozdzielenia:
- Internal tool calls (nie pokazywać jako sugestie)
- UI actions (pokazywać jako przyciski)
- User-facing suggestions (pokazywać jako klikalne chipy)

---

### 5.2 Słaba informacja zwrotna podczas generowania

**Status: 🆕 NOWE (powiązane z P38)**

P38 (Nieobserwowalne requesty sieciowe) dotyczy logowania — to jest wewnętrzne. User-facing feedback to osobny problem:
- Brak streamingu odpowiedzi
- Brak statusów (thinking / using tool / generating)
- Brak skeleton/loading state
- Tool calls pojawiają się przed tekstem

**Rekomendacja:** Dodać do BACKLOG jako nowy item. Wymaga:
- Researchu możliwości streamingu z obecnego backendu (NDJSON)
- Implementacji skeleton/loading state
- Status indicators dla etapów odpowiedzi
- Poprawy kolejności renderowania

---

### 5.3 Research: lepszy komponent/framework do chat UI

**Status: 🆕 NOWE — research task**

**Rekomendacja:** Dodać do BACKLOG jako research task. Do sprawdzenia:
- Gotowe frontendy/komponenty LangChain
- Rozwiązania Angular-compatible
- Nowe biblioteki Angular AI/chat
- Materiały Manfreda Steyera (Angular + AI)
- Możliwość streamingu z obecnego backendu Node/agent
- Rozwiązania obsługujące tool calls i structured output

---

## Podsumowanie — mapowanie na BACKLOG

### Już w BACKLOG (OPEN)

| # | Tytuł | Status | Uwzględnia |
|---|-------|--------|------------|
| P13 | FretboardOrchestrationService — Pipeline with no seam | OPEN | — |
| P14 | PatternBuilderService — Duplicated pattern resolution | OPEN | — |
| P15 | DomainService — Growing command handler surface | OPEN | — |
| P16 | FretboardDisplayService — Derived state from two sources | OPEN | — |
| P20 | enabledStrings — brak walidacji | OPEN | — |
| P22 | Wynik ćwiczenia na gryfie | OPEN | — |
| P23 | Bezpośrednie wejście do gryfu | OPEN | 3.1 features_grid auth |
| P24 | Ujednolicenie języka na polski | OPEN | — |
| P25 | Czytelność markerów i legenda | OPEN | 1.6 markery inne niż interval colors |
| P26 | Lekcja jako sekwencja | OPEN | 2.2 przycisk Sprawdź |
| P27 | Spójność wizualna auth | OPEN | — |
| P28 | Wykorzystanie powierzchni czatu | OPEN | 1.3 puste miejsce (częściowo) |
| P29 | Typografia i hierarchia | OPEN | — |
| P30 | Mobile redesign | OPEN | — |
| P34 | Niejednoznaczne etykiety strun E | OPEN | — |
| P35 | Przycisk Wyślij wyłączony w lekcji | OPEN | — |
| P38 | Nieobserwowalne requesty AI Chat | OPEN | 5.2 (częściowo) |

### Już w BACKLOG (DONE)

| # | Tytuł | Status | Uwagi |
|---|-------|--------|-------|
| P12 | FretboardSnapshot immutable refactor | DONE | — |
| P17 | Frontend Integration (auth, credentials, progress) | DONE | — |
| P18 | DomainService registry→switch + ExerciseService split | DONE | — |
| P19 | Vitest import cleanup | DONE | — |
| P21 | Markdown rendering | DONE | — |
| P31 | Angular NG0955 track duplicates | DONE | — |
| P32 | Angular NG0956 track by identity | DONE | — |
| P33 | Favicon 404 | DONE | — |
| P36 | Fretboard dot cursor | DONE | — |
| P39 | CHROMA_MAP enharmonic equivalents | DONE | 1.1 — wymaga re-weryfikacji |
| P40 | Nowe endpointy auth (change/reset password) | DONE | 4.1, 4.2 |

### NOWE — wymagają dodania do BACKLOG

| # | Tytuł | Priorytet | Uwagi |
|---|-------|-----------|-------|
| **N1** | Ukryć metronom (nie usuwać kodu) | Niski | 1.2 |
| **N2** | Puste miejsce obok metronomu — layout | Niski | 1.3 |
| **N3** | Cowboy chords — niekompletna lista + barre viz | Średni | 1.4 |
| **N4** | `.bottom-panel__scale-info` — analiza UX i redesign | Średni | 1.7, 2.1 |
| **N5** | Brak przejścia z `/app` do lekcji + bug czyszczenia stanu | Średni | 1.8 |
| **N6** | Utrata stanu lekcji po refreshu (F1) | **KRYTYCZNY** | 2.3 |
| **N7** | `Wyczyść widok` w outputcie modela | Niski | 5.1 |
| **N8** | Feedback podczas generowania odpowiedzi AI | Średni | 5.2 |
| **N9** | Research: lepszy chat UI framework | Niski | 5.3 |
| **N10** | `Practice ideas` — decyzja o przyszłości | Niski | 1.5 |
| **N11** | Dwie ścieżki zmiany hasła — decyzja UX | Niski | 4.2 |

### Błędy (bugs) do fixa

| # | Tytuł | Priorytet |
|---|-------|-----------|
| **B1** | `.bottom-panel__scale-info` nie czyści stanu przy wejściu do lekcji | Średni |
| **B2** | Brak kolorowania interwałów mimo P39 — wymaga re-diagnozy | Średni |
| **B3** | Brak potwierdzenia wysłania maila w forgot-password — jeśli faktycznie nie działa | Średni |

---

## Rekomendowane działania

### Natychmiastowe (przed kolejnym sprintem)
1. **Dodać N6 (utrata stanu po refreshu) do BACKLOG** — priorytet CRITICAL, to blokuje podstawowe UAT lekcji
2. **Zweryfikować B2** — odtworzyć przypadek z C# dur, sprawdzić czy problem leży w `CHROMA_MAP` czy w warstwie CSS
3. **Zweryfikować B3** — sprawdzić network przy forgot-password, czy backend zwraca 200

### Krótkoterminowe (najbliższy sprint)
4. Dodać N1 (ukrycie metronomu) — mały fix, szybki efekt
5. Dodać N5 (przejście z `/app` do lekcji) + B1 (czyszczenie stanu)
6. Dodać N8 (feedback przy generowaniu AI) — poprawia odczuwalną responsywność

### Średnioterminowe
7. N4 (redesign bottom panel) — wymaga analizy UX
8. N3 (cowboy chords) — wymaga ustalenia listy + designu barre
9. N9 (research chat UI) — przed większymi inwestycjami w chat

### Decyzje UX/product
10. N10 (Practice ideas) — usunąć / zostawić / włączyć do lekcji
11. N11 (dwie ścieżki zmiany hasła) — zostawić / połączyć
12. N7 (Wyczyść widok w outputcie) — jak traktować action tagi od modela