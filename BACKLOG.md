# BACKLOG

> **Stan na:** 2026-12-09 (po archiwizacji planów)
> Wszystkie zrealizowane itemy (P20, P22, P24, P34, P35, P41, P42, P52, P53, P54) przeniesione do [`CHANGELOG.md`](CHANGELOG.md).
> Zarchiwizowano 5 planów do [`archived-plans_2026-12-02.zip`](archived-plans_2026-12-02.zip).

---

## Architecture — Deepening opportunities

### P13: FretboardOrchestrationService — Pipeline with no seam

**Źródło:** Architecture Review Candidate 2 — [`plans/architecture-review-2026-09-10.md`](plans/architecture-review-2026-09-10.md)

## Motivation

`FretboardOrchestrationService` is a 148-line module whose 5 public `display*()` methods are each a fixed pipeline of 4-5 service calls. The interface (`displayScale()`, `displayChord()`, `displayCustomPattern()`, `displayPositions()`, `displayScaleWithChord()`) is nearly as complex as the implementation — each method is a unique composition of the same underlying steps.

**Deletion test:** Deleting this module would force `DomainService` to call `TonalFacadeService`, `FretboardNotePositionService`, `FretboardStateService`, and `MarkerRoleService` directly — the complexity would just *move* into `DomainService`, not concentrate. The module is **shallow**.

There is also no **seam** for testing the pipeline in isolation. Tests must mock all 4 injected services, making them brittle and coupled to the implementation.

## Solution

Introduce a **pipeline abstraction** that separates the "what to display" from the "how to display it". Define a `DisplayIntent` value object that captures the musical concept (pattern + root + optional compare target) and a `FretboardRenderer` interface that turns an intent into a `FretboardSnapshot`. The orchestration service becomes a thin coordinator that selects the right renderer. This creates a **seam** at the renderer boundary — tests can provide a fake renderer and assert on the snapshot.

## Files involved

- `src/app/services/fretboard-orchestration.service.ts`
- `src/app/domain/domain.service.ts`
- `src/app/services/fretboard-display.service.ts`

## Status

OPEN

---

### P14: PatternBuilderService — Duplicated pattern resolution

**Źródło:** Architecture Review Candidate 3 — [`plans/architecture-review-2026-09-10.md`](plans/architecture-review-2026-09-10.md)

## Motivation

When `DomainService.handleShowPattern()` runs, it calls **both** `FretboardOrchestrationService.displayScale()` (which resolves the pattern via `TonalFacadeService.resolvePattern()`) **and** `PatternBuilderService.setCurrentPattern()` (which re-resolves the same pattern from `SCALE_PATTERNS`/`CHORD_PATTERNS` intervals). The same musical concept is resolved twice — once for rendering, once for metadata.

**Deletion test:** Deleting `PatternBuilderService` would concentrate its `currentPattern` and `relatedChord` signals into `DomainService` or `FretboardStateService`. The complexity would concentrate — a good sign. But the `PatternInfo` construction logic (intervals, semitones, steps) would need a home.

This is a **locality violation**: understanding "what happens when a user selects a scale" requires reading two separate call chains that do overlapping work.

## Solution

Have `TonalFacadeService.resolvePattern()` return a richer result that includes both the simplified notes *and* the interval metadata (`PatternInfo`). Then `PatternBuilderService` becomes a thin wrapper that extracts the `PatternInfo` from the resolution result and exposes it as signals. The double resolution is eliminated — one call to `TonalFacadeService` produces both the rendering data and the metadata.

## Files involved

- `src/app/services/pattern-builder.service.ts`
- `src/app/services/tonal-facade.service.ts`
- `src/app/domain/domain.service.ts`

## Status

OPEN

---

### P15: DomainService — Growing command handler surface

**Źródło:** Architecture Review Candidate 4 — [`plans/architecture-review-2026-09-10.md`](plans/architecture-review-2026-09-10.md)

## Motivation

`DomainService` has grown to 387 lines with 8 command handlers and 8 query handlers. It injects 5 services directly. The registry pattern keeps dispatch clean, but the handlers themselves are growing in complexity — `handleShowPattern` calls orchestration, pattern builder, and emits state; `handleResolveShape` calls shape resolver, note service, orchestration, and computes fret ranges.

**Deletion test:** Deleting `DomainService` would force all its handlers into callers (`HomePageComponent`, AI tools). The complexity would *scatter* — a bad sign. But the module is becoming **shallow** in the sense that its interface (the set of command/query types) is growing faster than the implementation complexity per handler.

The real friction: adding a new command requires modifying `DomainService` in 3 places (type registration, handler method, imports). This violates the **open/closed principle** at the module level.

## Solution

Extract each handler into its own **handler module** — a separate class per command/query type that implements a common `CommandHandler` or `QueryHandler` interface. `DomainService` becomes a pure registry that discovers and wires handlers. This is a natural evolution of the existing registry pattern — the registry currently maps strings to lambdas; the next step is mapping strings to injectable handler classes.

## Files involved

- `src/app/domain/domain.service.ts`
- `src/app/domain/commands.ts`
- `src/app/domain/queries.ts`

## Status

OPEN

---

### P16: FretboardDisplayService — Derived state from two sources

**Źródło:** Architecture Review Candidate 5 — [`plans/architecture-review-2026-09-10.md`](plans/architecture-review-2026-09-10.md)

## Motivation

Per ADR 0005, `FretboardDisplayService` is the "single source of derived state". But it reads from **two** sources: `DomainService.currentState()` (immutable signal) for `markerDisplayMode` and `emphasis`, and `FretboardStateService.notes` (mutable array) + `scaleChordState()` (signal) for note positions and roles.

The `getMarkerCssClass()` and `getRoleCssClass()` methods are called from Angular templates during change detection. They read mutable state at arbitrary times, creating a **timing dependency** — the mutable state must be updated *before* change detection runs, or the display will be inconsistent.

**Deletion test:** Deleting this module would force its logic into templates or component classes — the complexity would *scatter*. The module itself is not shallow, but its dependency on two state sources makes it fragile.

## Solution

This candidate is **speculative** because it depends on Candidate 1 (mutable state → immutable snapshot). Once `FretboardStateService` produces an immutable `FretboardSnapshot`, `FretboardDisplayService` can derive all its CSS classes from a single source: the snapshot + `DomainState`. The timing dependency disappears because the snapshot is updated atomically before change detection.

## Files involved

- `src/app/services/fretboard-display.service.ts`
- `src/app/services/fretboard-state.service.ts`
- `src/app/domain/domain.service.ts`

## Status

OPEN

---

## UX & UI

### P23: Bezpośrednie wejście do gryfu ze strony głównej

**Źródło:** [`plans/ux-ui-audit-2026-10-05.md`](plans/ux-ui-audit-2026-10-05.md) — Problem 4

## Motivation

Pierwszy ekran na wszystkich rozmiarach eksponuje hero, opis produktu i logowanie/rejestrację; gryf jest poza widokiem. Karty funkcji są klikalne i przekierowują do `/app?action=...`, ale żadna nie jest jednoznacznym przyciskiem „Otwórz gryf / Wypróbuj bez rejestracji". Nowy użytkownik nie widzi od razu kluczowego narzędzia i może odczytać konto jako warunek rozpoczęcia nauki.

Dodatkowo: linki w `.features__grid` kierują przez flow wymagający logowania — to niespójne z założeniem, że podstawowe funkcje gryfu nie wymagają logowania.

## Solution

Dodać wyraźny, bezrejestracyjny punkt wejścia do gryfu na stronie głównej. Dodać mały, rzeczywisty podgląd gryfu (lub statyczną grafikę) już na hero. Zachować istniejące karty funkcji i lekcje. Poprawić routing/guards dla linków z landing page.

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/app/landing-page/landing-page.component.html` | Dodać przycisk „Wypróbuj gryf" (bez rejestracji) w hero; dodać miniaturę gryfu |
| `src/app/landing-page/landing-page.component.ts` | Dodać `goToApp()` dla niezalogowanych (bez przekierowania do auth) |
| `src/app/landing-page/landing-page.component.scss` | Style dla nowego CTA i miniatury |
| `src/app/app-page/app-page.component.ts` | Upewnić się że `?action=show-pattern` działa bez auth |

## Kolejność implementacji

1. Dodać `goToApp()` w landing-page.component.ts — nawigacja do `/app` bez auth
2. Dodać przycisk „Wypróbuj gryf" w hero, nad `Create Account` / `Sign In`
3. Dodać miniaturę gryfu (SVG lub screenshot) obok/poniżej CTA
4. Style: wyróżnić nowy CTA kolorem akcentu
5. Sprawdzić routing/guards dla linków `.features__grid`

## MVP

- Niezalogowany użytkownik może kliknąć „Wypróbuj gryf" i wejść do `/app`
- Gryf jest widoczny (pusty, z neutralnymi markerami)
- Auth CTA pozostają dostępne, ale nie blokują dostępu
- Linki w `.features__grid` nie wymagają logowania dla podstawowych funkcji

## Done when

- Przycisk „Wypróbuj gryf" prowadzi do `/app` bez auth
- Strona główna pokazuje miniaturę gryfu
- `npm test` succeeds

## Status

OPEN

---

### P25: Czytelność markerów i dostępność legendy

**Źródło:** [`plans/ux-ui-audit-2026-10-05.md`](plans/ux-ui-audit-2026-10-05.md) — Problem 5

## Motivation

Puste markery w początkowym `/app` są ciemnoszare na ciemnym gryfie i słabo widoczne. Po aktywacji kolorowe kropki mają litery nut, podczas gdy legenda opisuje stopnie interwałowe. Legenda jest długa i na mobile ucieka poza ekran. Kolor bez stale dostępnego klucza nie wyjaśnia funkcji, a sama barwa nie jest niezawodnym rozróżnieniem dla osób z zaburzeniami widzenia barw.

Tryby markerów inne niż `interval-colors` (`note-names`, `neutral-dots`) wyglądają słabo — proste białe kropki bez dopracowanej stylistyki.

## Solution

Podnieść kontrast neutralnych kropek. Dodać redundantne cechy markerów (kształt, obwódka, tooltip). Utrzymać legendę blisko gryfu i w obrębie viewportu. Pokazać wybrany wzór/root w nagłówku widoku. Poprawić wygląd `note-names` i `neutral-dots`.

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/app/guitar-neck/guitar-neck.component.scss` | Podnieść kontrast/kolor neutralnych kropek (`.neutral-dot`) |
| `src/app/guitar-neck/guitar-neck.component.html` | Dodać `title`/tooltip do markerów z nazwą nuty i interwału |
| `src/app/legend/legend.component.html` | Użyć `position: sticky` lub inny mechanizm by legenda była w viewporcie |
| `src/app/legend/legend.component.scss` | Style dla sticky legendy, zawijanie na mobile |
| `src/app/services/marker-role.service.ts` | Dodać kształt/obwódkę jako redundantne kodowanie (oprócz koloru) |
| `src/app/freatboard/freatboard.component.html` | Tooltip na klikalnych pozycjach |

## Kolejność implementacji

1. Poprawić kontrast neutralnych kropek
2. Dodać tooltip z nazwą nuty i interwału do markerów
3. Dodać redundantne kodowanie (kształt/obwódka) w `MarkerRoleService`
4. Ustawić legendę jako sticky w obrębie viewportu
5. Poprawić wygląd `note-names` i `neutral-dots`

## MVP

- Neutralne kropki są widoczne na ciemnym gryfie
- Każdy marker ma tooltip z nazwą nuty i interwału
- Legenda jest widoczna bez przewijania (sticky)
- Markery mają redundantne kodowanie (nie tylko kolor)
- Tryby `note-names` i `neutral-dots` wyglądają dopracowanie

## Done when

- Kontrast neutralnych kropek poprawiony
- Tooltip działa na hover dla wszystkich markerów
- Legenda pozostaje w viewporcie podczas przewijania
- `npm test` succeeds

## Status

OPEN

---

### P26: Lekcja jako sekwencja — wydzielenie zadania od historii rozmowy

**Źródło:** [`plans/ux-ui-audit-2026-10-05.md`](plans/ux-ui-audit-2026-10-05.md) — Problem 9
**Plan implementacji:** [`plans/lesson-sequence-redesign.md`](plans/lesson-sequence-redesign.md)

## Motivation

Odpowiedź nauczyciela, prośba użytkownika i aktywne zadanie występują jako kolejne długie dymki w czacie. Prompt pozostaje na dole, a akcja „Sprawdź" przenosi się nad gryf. Uczący się nie zawsze wie, czy ma czytać, klikać nuty, czy już odpowiadać w czacie. Instrukcja ćwiczenia ginie w historii wiadomości.

Dodatkowo: przycisk `Sprawdź` nie wyróżnia się wizualnie jako primary CTA.

## Solution

Wizualnie wydzielić bieżące zadanie (krótkie polecenie i status), zostawiając historię wyjaśnień w czacie. Dodać jasny postęp lekcji oraz jeden kontekstowy następny krok. Przycisk `Sprawdź` powinien być wyraźnym primary CTA. Wymaga zmian zarówno we frontendzie (UI lekcji) jak i backendzie (struktura odpowiedzi AI).

Szczegółowy plan: [`plans/lesson-sequence-redesign.md`](plans/lesson-sequence-redesign.md)

## Status

OPEN

---

### P27: Spójność wizualna formularzy auth

**Źródło:** [`plans/ux-ui-audit-2026-10-05.md`](plans/ux-ui-audit-2026-10-05.md) — Problem 8

## Motivation

Logowanie i rejestracja mają ciemnogranatowe karty, niebieskie przyciski i linki na prawie białym tle, podczas gdy narzędzie jest jasne z zielonym akcentem. Zmiana motywu między wejściem na stronę i kontem osłabia spójność produktu.

## Solution

Przenieść typografię, kolory akcentu, stany fokusu i przyciski do tych samych tokenów CSS co reszta aplikacji. Zachować prosty, skoncentrowany układ formularzy. Sprawdzić kontrast linków i CTA.

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/app/auth/login/login.component.scss` | Użyć zmiennych CSS z `styles.scss` zamiast hardcoded kolorów |
| `src/app/auth/login/login.component.html` | Użyć klas `.btn--primary` zamiast inline style |
| `src/app/auth/register/register.component.scss` | J.w. — dopasować do palety aplikacji |
| `src/app/auth/register/register.component.html` | Użyć klas `.btn--primary` |
| `src/styles.scss` | Dodać brakujące tokeny (jeśli potrzeba) dla formularzy |

## Kolejność implementacji

1. Zidentyfikować tokeny CSS używane w głównej aplikacji (kolory, fonty, spacing)
2. Zastosować je w login.component.scss
3. Zastosować je w register.component.scss
4. Sprawdzić kontrast linków i CTA

## MVP

- Formularze auth używają tych samych kolorów akcentu co reszta aplikacji
- Przyciski używają tych samych klas co główne CTA
- Linki mają dobry kontrast

## Done when

- Login i register nie mają ciemnogranatowych kart
- Przyciski są w kolorze akcentu aplikacji (zielony)
- Typografia jest spójna z resztą
- `npm test` succeeds

## Status

OPEN

---

### P28: Wykorzystanie powierzchni czatu na desktopie

**Źródło:** [`plans/ux-ui-audit-2026-10-05.md`](plans/ux-ui-audit-2026-10-05.md) — Problem 7

## Motivation

W stanie AI Chat panel jest podzielony na pustą lewą kolumnę i czat po prawej. Obszar rozmowy zaczyna się od pustej historii. Na desktopie (1440×900) lewa kolumna marnuje połowę dostępnej powierzchni. Nie wiadomo, czy lewa część ma zawierać gryf, czy aplikacja nie załadowała treści.

## Solution

Jeśli lewa kolumna ma być gryfem, umieścić tam rzeczywisty kontekst i krótki opis aktualnego stanu. Jeśli nie, wykorzystać szerokość na rozmowę i przykłady promptów, zamiast utrzymywać pusty panel.

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/app/app-page/app-page.component.html` | Layout AI Chat: jedna kolumna (full-width) lub gryf + wąski czat |
| `src/app/app-page/app-page.component.scss` | Responsywny podział na kolumny |
| `src/app/chat/chat.component.scss` | Szerokość czatu, max-width |

## Kolejność implementacji

1. Zdecydować: jedna kolumna (full-width czat) czy dwie (gryf + czat)
2. Zaimplementować wybrany layout
3. Testy wizualne na 1440×900 i 1366×768

## MVP

- AI Chat nie ma pustej lewej kolumny
- Czat wykorzystuje dostępną szerokość ekranu
- Responsywność: na wąskich ekranach czat jest pełną szerokością

## Done when

- Pusta lewa kolumna nie występuje
- Czat ma rozsądną szerokość (min 600px na desktopie)
- `npm test` succeeds

## Status

OPEN

---

### P29: Porządkowanie typografii i hierarchii

**Źródło:** [`plans/ux-ui-audit-2026-10-05.md`](plans/ux-ui-audit-2026-10-05.md) — Problem 10

## Motivation

Strona główna łączy duże szeryfowe nagłówki z sans-serifowymi kartami. Główne narzędzie ma drobne etykiety nad gryfem, a auth używa innej skali fontu i odcieni. Część ważnych informacji (stopnie i legenda) ma podobny ciężar do drugorzędnych elementów.

## Solution

Ustalić niewielką skalę typograficzną dla tytułu trybu, etykiet kontrolnych, danych muzycznych i pomocy. Nie zmieniać gryfu w dekoracyjny hero. Priorytetem pozostaje czytelny odczyt markerów.

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/styles.scss` | Zdefiniować zmienne CSS dla font-size: `--fs-title`, `--fs-label`, `--fs-data`, `--fs-legend` |
| `src/app/landing-page/landing-page.component.scss` | Użyć zmiennych typograficznych |
| `src/app/header/header.component.scss` | Użyć zmiennych typograficznych |
| `src/app/legend/legend.component.scss` | Użyć zmiennych typograficznych |
| `src/app/auth/login/login.component.scss` | Użyć zmiennych typograficznych |
| `src/app/auth/register/register.component.scss` | Użyć zmiennych typograficznych |

## Kolejność implementacji

1. Zdefiniować zmienne CSS w `styles.scss`
2. Zastosować w landing page
3. Zastosować w header i legend
4. Zastosować w auth

## MVP

- Wszystkie widoki używają wspólnej skali typograficznej
- Legenda i dane muzyczne mają odpowiedni ciężar wizualny

## Done when

- Zmienne CSS dla font-size zdefiniowane w `styles.scss`
- Landing page, header, legenda, auth używają tych samych zmiennych
- `npm test` succeeds

## Status

OPEN

---

### P30: Mobile redesign — responsywny układ gryfu i paneli

**Źródło:** [`plans/ux-ui-audit-2026-10-05.md`](plans/ux-ui-audit-2026-10-05.md) — Problem 1
**Plan implementacji:** [`plans/mobile-redesign.md`](plans/mobile-redesign.md)

## Motivation

Na 390 px szerokości pasek wyboru skali/akordu nie mieści się w widoku, gryf pokazuje tylko część progów, a użytkownik musi jednocześnie przewijać stronę pionowo i elementy poziomo. Przy relacji dochodzą ucięta legenda i obok siebie dwie kolumny szczegółów, z których druga wypada poza ekran. Nauka wymaga widzieć nuty i ich relacje przestrzenne — niewidoczny fragment gryfu utrudnia ćwiczenie.

## Solution

Na wąskim ekranie składać wybór w krótkie, zawijane sekcje lub kompaktowy pasek. Pokazywać jawny zakres widocznych progów i proste sterowanie przesuwaniem gryfu. Szczegóły porównania układać w pionie, legendę zawijać albo udostępniać jako czytelny panel dostępny przy gryfie. Nie zmniejszać gryfu do nieczytelnych markerów.

Szczegółowy plan: [`plans/mobile-redesign.md`](plans/mobile-redesign.md)

## Status

OPEN

---

## QA & Testing

### P38: Nieobserwowalne requesty sieciowe podczas AI Chat

**Źródło:** [`test-results/qa-crash-test-report.md`](test-results/qa-crash-test-report.md) — P2

## Motivation

Podczas interakcji z AI Chat, standardowe monitorowanie network requests nie wykazuje żadnych zapytań. Chat używa NDJSON streamingu, który nie jest przechwytywany przez standardowe narzędzia. Utrudnia to debugowanie API, weryfikację obsługi błędów i monitorowanie postępu streamingu.

## Solution

Dodać jawny logging requestów/responseów po stronie frontendu (Angular `HttpClient` interceptor) lub dodać dedykowany endpoint health-check dla czatu. Backend już wysyła eventy NDJSON — frontend powinien logować rozpoczęcie/zakończenie streamingu.

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/app/chat/services/chat.service.ts` | Dodać logging: `console.debug` przy starcie/końcu streamingu, błędach |
| `src/app/services/chat-api.service.ts` | Dodać interceptable logging przez `HttpClient` |

## Kolejność implementacji

1. Dodać logging w `ChatService.send()` — start streamingu, pierwszy token, błąd, koniec
2. Dodać logging w `ChatApiService` — URL, status, czas trwania
3. Opcjonalnie: dodać endpoint `GET /api/chat/health` w backendzie

## MVP

- Network requests są widoczne w logach konsoli
- Można zweryfikować czy API zostało wywołane

## Done when

- `ChatService` loguje start/koniec streamingu
- `ChatApiService` loguje URL i status odpowiedzi
- `npm test` succeeds

## Status

OPEN

---

## Nowe itemy (dodane 2026-12-01)

### P43: Cowboy chords — niekompletna lista + barre viz

**Źródło:** Testowanie 2026-12-01

## Motivation

Lista `Shape > Cowboy` nie obejmuje pełnego zestawu podstawowych akordów otwartych. Osobny temat: sposób wizualizacji barre chords na gryfie/diagramie.

## Do zrobienia

- Audyt obecnych kształtów w [`guitar-shapes.ts`](src/app/shared/model/guitar-shapes.ts)
- Ustalenie pełnej listy open chords
- Implementacja brakujących kształtów
- Design wizualizacji barre (np. linia przez próg, oznaczenie "barre" na diagramie)

## Status

OPEN

---

### P44: `.bottom-panel__scale-info` — redesign/analiza UX

**Źródło:** Testowanie 2026-12-01

## Motivation

Sekcja `.bottom-panel__scale-info` jest obecnie chaotyczna i wymaga przeorganizowania. Problem nie dotyczy tylko stylowania — nie jest jasne:
- jakie informacje powinny być tam stale
- jakie zależą od aktualnego trybu
- co powinno się dziać, gdy nie ma aktywnej skali/akordu

Dodatkowo: w trybie lekcji panel pozostaje pusty gdy treść nie jest związana ze skalą/akordem/compare mode.

## Do osobnej analizy UX

Wymaga decyzji: panel dynamiczny zależny od kontekstu, ukrywanie nieużywanych sekcji, albo przebudowa całego bottom workspace.

## Status

OPEN

---

### P45: Brak przejścia z `/app` do lekcji + bug czyszczenia stanu

**Źródło:** Testowanie 2026-12-01

## Motivation

Z poziomu `/app` nie ma bezpośredniego wejścia do Lesson Mode. Obecny flow: `/app` → strona główna → lekcja.

Dodatkowy bug: po wejściu do lekcji `.bottom-panel__scale-info` może zachować wartości z wcześniejszego stanu `/app`. Powinno nastąpić poprawne wyczyszczenie lub przełączenie kontekstu widoku.

## Do zrobienia

- Dodać sensowne wejście do lekcji bez konieczności wracania na landing page
- Fix: czyścić `.bottom-panel__scale-info` przy starcie lekcji

## Status

OPEN

---

### P46: `Wyczyść widok` w outputcie modela

**Źródło:** Testowanie 2026-12-01

## Motivation

Akcja `Wyczyść widok` nie powinna automatycznie pojawiać się w outputcie modelu jako klikalna sugestia. Należy uwzględnić rozdzielenie:
- internal tool calls (nie pokazywać jako sugestie)
- UI actions (pokazywać jako przyciski)
- user-facing suggestions (pokazywać jako klikalne chipy)

## Status

OPEN

---

### P47: Feedback podczas generowania odpowiedzi AI

**Źródło:** Testowanie 2026-12-01

## Motivation

Chat sprawia wrażenie mało responsywnego. Agent zaczyna pracę, pojawiają się czasem tool links/actions, ale właściwy tekst pojawia się dopiero po dłuższym czasie. Użytkownik nie widzi czytelnie, na jakim etapie jest odpowiedź.

## Do przeanalizowania

- Streaming odpowiedzi
- Statusy typu `thinking / using tool / generating`
- Skeleton/loading state
- Sposób prezentacji tool calls
- Kolejność renderowania tool results vs tekstu

## Status

OPEN

---

### P48: Research — lepszy komponent/framework do chat UI

**Źródło:** Testowanie 2026-12-01

## Motivation

Sprawdzić dostępne rozwiązania, zanim będziemy dalej rozwijać własny chat UI.

## Do researchu

- Gotowe frontendy/komponenty LangChain
- Rozwiązania Angular-compatible
- Nowe biblioteki Angular AI/chat
- Materiały Manfreda Steyera (Angular + AI)
- Możliwość streamingu z obecnego backendu Node/agent
- Rozwiązania obsługujące tool calls i structured output

Cel: nie budować ręcznie infrastruktury UI chatu, jeśli istnieje dojrzałe rozwiązanie pasujące do Angulara i obecnego backendu.

## Status

OPEN

---

### P49: `Practice ideas` — decyzja o przyszłości

**Źródło:** Testowanie 2026-12-01

## Motivation

Sekcja `PracticePrompts` może być redundantna po wprowadzeniu Lesson Mode. Do decyzji:
- usunąć
- zostawić jako niezależne szybkie sugestie
- albo włączyć jej treść do lekcji/praktyki

Na razie nie usuwać bez decyzji UX/product.

## Status

OPEN

---

### P50: Dwie ścieżki zmiany hasła — decyzja UX

**Źródło:** Testowanie 2026-12-01

## Motivation

Obecnie istnieją dwa miejsca związane ze zmianą hasła:
- `/change-password` — dedykowana strona (guarded)
- Settings → sekcja "Zmień hasło"

Do sprawdzenia: czy oba są potrzebne, czy mają różne znaczenie, czy należy je połączyć w jeden spójny flow.

## Status

OPEN

---

### P55: Thread Separation — rozdzielenie Free Chat i Lesson

**Źródło:** [`plans/lesson-chat-separation.md`](plans/lesson-chat-separation.md) + ADR 0011

## Motivation

Dwa błędy CRITICAL:
1. **Kontekst lekcji wycieka do narzędzi i swobodnego czatu** — po wyjściu z lekcji i wejściu w Skale/Interwały/Compare/Asystent AI, lekcja nadal wpływa na odpowiedzi AI.
2. **Przycisk „Wyślij" zablokowany po odświeżeniu `/app`** — `ready` nigdy nie jest `true` po wejściu przez `action=ai-mode`.

## Rozwiązanie

- Podział `ChatService` na `FreeChatService` i `LessonChatService` — osobne threadId, messages, stan
- Fix przycisku „Wyślij": usunąć `ready` z blokady, zostawić `[disabled]="!query.trim()"`
- Free Chat persistuje do `session_state` (`lessonId=null`), przywracany przy kolejnych wejściach
- Przycisk „Wyczyść czat" z alertem potwierdzającym

## Status

DONE (2026-12-09, branch `feature/lesson-chat-separation`)

---

### P51: Puste miejsce obok metronomu — layout

**Źródło:** Testowanie 2026-12-01

## Motivation

Po wejściu do aplikacji część obszaru obok metronomu pozostaje pusta. Do rozwiązania: albo sensownie zagospodarować ten obszar, albo nie renderować pustego kontenera w DOM.

## Status

OPEN

---

### P56: DomainState snapshot in chat requests — fix agent seeing empty fretboard

**Źródło:** [`plans/p56-domain-state-stream.md`](plans/p56-domain-state-stream.md)

## Motivation

Agent AI opisuje pusty gryf po zmianie widoku (Compare, skala + akord).
FE nie wysyła `domainState` w body requestu, BE nie zwraca `compareTarget`
w narzędziu `get_current_view`.

## Rozwiązanie

1. **FE:** `ChatBody.domainState` → required. `processStream()` przyjmuje
   `domainState` jako parametr i dołącza do body. Call site odczytuje
   `DomainService.currentState()` tuż przed wysyłką.
2. **BE:** `get_current_view` zwraca `compareTarget` gdy porównanie jest aktywne.
3. **Testy:** FE — regresja snapshotu na granicy wysyłki. BE — test
   `get_current_view` z `compareTarget`.

## Status

OPEN

---

### P57: Follow-upy po P55 — 4 bugfixy + poprawka testu 9.7

**Źródło:** Code review FE bd97da24 / BE 7fc4d8b9 — [`plans/verify-code-review-2026-12-09.md`](plans/verify-code-review-2026-12-09.md)

## Motivation

Po wdrożeniu P55 (Thread Separation) znaleziono 4 bugi i 1 słabą asercję testową. Wszystkie to małe zmiany (1-2 linii kodu), ale dotyczą krytycznych ścieżek: zapis stanu sesji, callback interruptu w lekcji, czyszczenie serwisu przy nawigacji, wyścig we Free Chat.

## Skład

### 1. P1 · BE — pierwszy zapis sesji (owner check)

**Plik:** backend (poza tym repo)
**Zmiana:** Przed zapisem do `session_state` sprawdź właściciela wątku w `chat_threads`.
**Test:** Dwa konta — użytkownik A zapisuje stan, użytkownik B dostaje 403.

### 2. P1 · Lekcja — brak `onInterrupt` w `send()`

**Pliki:**
- [`src/app/chat/services/lesson-chat.service.ts:137`](src/app/chat/services/lesson-chat.service.ts:137) — dodać `(waiting) => { this._waitingForUser = waiting; }` do wywołania `processStream()`
- [`src/app/chat/services/stream-helper.ts:137`](src/app/chat/services/stream-helper.ts:137) — przekazać `onInterrupt` do rekurencyjnego wywołania

### 3. P1 · Nawigacja — brak `setActiveService(null)` przy `/app`

**Plik:** [`src/app/app-page/app-page.component.ts:100`](src/app/app-page/app-page.component.ts:100)
**Zmiana:** Przed `return` dodać `this.chatService.setActiveService(null);`

### 4. P2 · Free Chat — wyścig `startOrResume()` / `send()`

**Plik:** [`src/app/chat/services/free-chat.service.ts`](src/app/chat/services/free-chat.service.ts)
**Zmiana:** Dodać `_initPromise`, czekać na niego w `send()` przed wysyłką.

### 5. Test 9.7 — słaba asercja `toBeVisible()`

**Plik:** [`e2e/regression/009-thread-separation-full.spec.ts:72`](e2e/regression/009-thread-separation-full.spec.ts:72)
**Zmiana:** Zastąpić `await expect(appShell.fretboard).toBeVisible()` asercją sprawdzającą zmianę zawartości (np. root note C → D).

## Status

DONE (2026-12-09)

---
-------

## AG-UI Migration (Frontend)

**Decyzja:** AG-UI + `@copilotkit/angular@0.7.0` + `@ag-ui/client@1.0.5`. Express + AG-UI adapter, zero nowych serwisów.
**Plan (BE):** [`plans/agui-migration-plan.md`](plans/agui-migration-plan.md)
**ADR:** [`docs/adr/0001-adopt-agui-protocol.md`](docs/adr/0001-adopt-agui-protocol.md) (w repo BE)

### [x] PR 2 (FE): Free Chat za flagą

- Instalacja `@copilotkit/angular@0.7.0` + `@ag-ui/client@1.0.5`
- Modyfikacja `ChatApiService` i `stream-helper.ts` — wybór transportu za flagą (`environment.features.useAgUi`)
- AG-UI eventy → istniejący model widoku
- Obsługa anulowania (`abortRun()`)
- **Zależności:** PR 1 (BE — kontrakt AG-UI i testy)
- **Kryterium:** UI wyświetla pierwszy tekst przed końcem runu, zmiana gryfu między fragmentami
- **Stan:** Wdrożone (feature flag `useAgUi: false` w environment)

### [ ] PR 3 (FE): Lesson Mode za flagą

- Przekazać `useAgUi` do `processStream()` w `LessonChatService` (`send()`, `sendRaw()`, `notifyExerciseSubmitted()`)
- Pauza: `RUN_FINISHED.outcome.type === "interrupt"` + `resume[]` — obsłużone przez `ChatApiService.sendAgUi()`, wystarczy podłączyć
- Start lekcji (`intent: "lesson-start"`) — `forwardedProps.guitarNeck.intent` już w `sendAgUi()`
- Zgłoszenie ćwiczenia (`intent: "exercise-submitted"`) — analogicznie
- Powrót po odświeżeniu (checkpoint) — istniejący `tryRestoreSession()` działa z AG-UI
- **Zależności:** PR 2 (FE)
- **Kryterium:** Start lekcji nie pokazuje promptu, powrót do NDJSON lekcji działa

### [x] PR 4 (FE): Wdrożenie i cleanup

- Testy za Caddy (flush, proxy, rozłączenie) — BE, zrobione w agent repo
- Włączenie flag dla obu trybów (`useAgUi: true` w environment)
- Decyzja o usunięciu NDJSON — podjęta, NDJSON usunięty
- Usunięcie martwego kodu: NDJSON `send()` w `ChatApiService`, `useAgUi` param z `processStream()`
- **Zależności:** PR 3 (FE)
- **Kryterium:** Produkcyjny smoke test, możliwość powrotu bez migracji danych
- **Stan:** Wdrożone (branch `feature/PR4-agui-cleanup`)

---

## Tooling (FE-only)

### P57: Konfiguracja vitest — brak vitest.config.ts

**Problem:** FE (Guitar neck UI) ma `vitest` w devDependencies, ale brak `vitest.config.ts`. Próba uruchomienia `npx vitest run` kończy się błędem `Cannot read properties of undefined (reading 'config')`. Testy jednostkowe są odpalane przez `ng test` (Angular test builder), ale nowe testy w [`src/app/services/chat-api-finalization.spec.ts`](src/app/services/chat-api-finalization.spec.ts) używają vitest API (`vi.mock`, `describe`, `it`).

BE (guitar-neck-agent) ma poprawny [`vitest.config.ts`](../../guitar-neck-agent/vitest.config.ts) z `globals: true` — testy działają.

**Rozwiązanie:** Dodać `vitest.config.ts` w katalogu głównym FE z:
- `globals: true` — dla `describe`/`it`/`expect` bez importu
- `include: ['src/**/*.spec.ts']` — tylko testy jednostkowe (bez `e2e/`)
- Ewentualnie `setupFiles` jeśli potrzebne mocki Angular

**Blokuje:** Uruchomienie testów z `chat-api-finalization.spec.ts`

---