# BACKLOG

> **Stan na:** 2026-12-01 (po release v0.15.0)
> Wszystkie zrealizowane itemy (P12, P17, P18, P19, P21, P31, P32, P33, P36, P39, P40) przeniesione do [`CHANGELOG.md`](CHANGELOG.md).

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

## Bugs & Fixes

### P20: enabledStrings — brak walidacji w selectNote i UI

**Źródło:** [`plans/ai-teacher-e2e-report.md`](plans/ai-teacher-e2e-report.md) — Issues 4 i 5
**Plan implementacji:** [`plans/fix-enabledstrings-bugs.md`](plans/fix-enabledstrings-bugs.md)

## Motivation

Raport E2E wykazał dwie nieprawidłowości związane z `enabledStrings`:

1. **Brak walidacji w `ExerciseService.selectNote()`** — domena akceptuje `select-note` dla wyłączonych strun. `selectNote()` sprawdza pozycję (string 1-6, fret 0-24) ale NIE sprawdza `currentState.enabledStrings[string-1]`. Konsola pokazuje `select-note` dla stringów 1-6 mimo że tylko string 6 był wizualnie aktywny.

2. **Brak checka `enabledStrings` w `isPhysicalPositionInRange()`** — w trybie exercise template używa `isPhysicalPositionInRange()` do renderowania klikalnych przycisków. Ta metoda sprawdza zakres stringa i progu, ale NIE sprawdza `enabledStrings[stringIndex]`. Przez to nuty na wyłączonych strunach są renderowane jako klikalne.

3. **Nieprecyzyjne opisy w AI tool schemas** — `enabledStrings` w `setViewSchema` i `startExerciseSchema` nie wyjaśnia mapowania indeksów tablicy na numery strun gitarowych. Agent AI może konstruować tablicę z błędnym mapowaniem (indeks 4 = struna 5 A, indeks 5 = struna 6 E).

## Rozwiązanie

1. **`ExerciseService.selectNote()`** — dodać walidację: jeśli `!currentState.enabledStrings[string - 1]`, zwrócić błąd `INVALID_POSITION`.
2. **`FreatboardComponent.isPhysicalPositionInRange()`** — dodać check: jeśli `!domainService.currentState().enabledStrings[stringIndex]`, zwrócić `false`.
3. **`domain-tools.ts`** — zaktualizować opisy Zod: "Indeksy: 0=struna 1 (cienkie E), 1=struna 2 (B), 2=struna 3 (G), 3=struna 4 (D), 4=struna 5 (A), 5=struna 6 (grube E)".

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/app/domain/exercise.service.ts` | Dodać `enabledStrings` check w `selectNote()` |
| `src/app/freatboard/freatboard.component.ts` | Dodać `enabledStrings` check w `isPhysicalPositionInRange()` |
| `src/app/chat/tools/domain-tools.ts` | Poprawić opisy `enabledStrings` w schematach Zod |

## Status

DONE (2026-12-02)

---

### P22: Wynik ćwiczenia na gryfie

**Źródło:** [`plans/ux-ui-audit-2026-10-05.md`](plans/ux-ui-audit-2026-10-05.md) — Problem 3
**Plan implementacji:** [`plans/exercise-result-on-fretboard.md`](plans/exercise-result-on-fretboard.md)

## Motivation

Po kliknięciu „Sprawdź" odpowiedź podaje trafienia i brakujące pozycje wyłącznie jako tekst w czacie. Gryf wraca do widoku bez wyraźnego oznaczenia poprawnych i pominiętych nut. Użytkownik musi pamiętać wynik słowny i sam mapować go z powrotem na gryf. W edukacyjnym zadaniu o lokalizacji dźwięków to właśnie gryf powinien pokazywać korektę.

## Solution

Utrzymać stan odpowiedzi na gryfie po sprawdzeniu: odróżnić poprawne wybory, pominięcia i błędne kliknięcia kolorami/kształtami markerów. Obok pokazać zwięzłe podsumowanie (np. „7 znalezionych, 5 pominiętych") oraz następny krok. Dłuższe wyjaśnienie zostawić nauczycielowi w czacie.

Szczegółowy plan: [`plans/exercise-result-on-fretboard.md`](plans/exercise-result-on-fretboard.md)

## Status

DONE (2026-12-04)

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

### P24: Ujednolicenie języka interfejsu na polski

**Źródło:** [`plans/ux-ui-audit-2026-10-05.md`](plans/ux-ui-audit-2026-10-05.md) — Problem 6
**Plan implementacji:** [`plans/p24-i18n-polish-interface.md`](plans/p24-i18n-polish-interface.md)

## Motivation

Na `/app` dominują angielskie etykiety: „I want to", „Show", „Range", „Custom", „Intervals Legend", „Markers", podczas gdy ćwiczenie i szczegóły są po polsku. Strona główna ma angielskie opisy, karty lekcji są polskie. Początkujący musi przełączać język w ramach jednego zadania.

## Solution

Użyć `@angular/localize` z `pl-PL` jako source locale. Oznaczyć wszystkie stringi UI atrybutami `i18n` (HTML) i funkcją `$localize` (TypeScript). Terminy gitarowe (bend, slide, fret, interval names) pozostają angielskie.

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/app/toolbox/toolbox-builder.component.html` | `i18n` atrybuty dla wszystkich stringów |
| `src/app/toolbox/toolbox-builder.component.ts` | `$localize` dla `intentDisplayFn` |
| `src/app/range-toolbar/range-toolbar.component.html` | `i18n` atrybuty |
| `src/app/range-toolbar/range-toolbar.component.ts` | `$localize` dla presetów |
| `src/app/legend/legend.component.html` | `i18n` atrybuty |
| `src/app/landing-page/landing-page.component.html` | `i18n` atrybuty dla całej strony |
| `src/app/header/header.component.html` | `i18n` dla "AI Chat" |
| `src/app/string-toggle/string-toggle.component.ts` | `$localize` dla aria-label/title |
| `angular.json` | Konfiguracja locale `pl-PL` |

## Kolejność implementacji

1. Konfiguracja `@angular/localize` w `angular.json`
2. Toolbox (najbardziej widoczny)
3. Range toolbar + Legenda
4. Landing page
5. Header + String toggle
6. Ekstrakcja XLF + weryfikacja

## MVP

- Wszystkie kontrolki na `/app` są po polsku
- Landing page jest po polsku
- Terminy gitarowe (bend, slide, fret) pozostają angielskie

## Done when

- `I want to` → `Chcę:`
- `Show` → `Pokaż`
- `Range` → `Zakres`
- `Intervals Legend` → `Legenda interwałów`
- Landing page hero i karty po polsku
- `npm test` succeeds
- `npm run build:prod` succeeds

## Status

DONE (2026-12-02)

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

### P34: Niejednoznaczne etykiety strun E (niskie E vs wysokie E)

**Źródło:** [`test-results/qa-crash-test-report.md`](test-results/qa-crash-test-report.md) — UX1

## Motivation

Zarówno niskie E (6. struna, E2) jak i wysokie E (1. struna, E4) są oznaczone jako "E string" w string toggle. Aria-label to `"Show notes on E string"` dla obu. Użytkownik nie może rozróżnić którą strunę przełącza bez liczenia strun z układu wizualnego.

## Solution

Dodać rozróżnienie w etykietach: "E (niskie)" / "E (wysokie)" lub "E2" / "E4". Zaktualizować zarówno widoczne etykiety jak i aria-label.

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/app/string-toggle/string-toggle.component.ts` | Dodać mapowanie stringIndex → etykieta: `['E (wysokie)', 'B', 'G', 'D', 'A', 'E (niskie)']` |
| `src/app/string-toggle/string-toggle.component.html` | Użyć zmapowanych etykiet zamiast generycznych |

## Kolejność implementacji

1. Dodać tablicę etykiet w `string-toggle.component.ts`
2. Użyć w template zamiast generycznej "E string"
3. Zaktualizować testy jeśli sprawdzają etykiety

## MVP

- Struny E mają rozróżnialne etykiety
- Aria-label również rozróżnia

## Done when

- String toggle pokazuje "E (wysokie)" dla struny 1 i "E (niskie)" dla struny 6
- Aria-label jest unikalny dla każdej struny
- `npm test` succeeds

## Status

DONE (2026-12-02)

---

### P35: Przycisk "Wyślij" wyłączony przy starcie lekcji

**Źródło:** [`test-results/qa-crash-test-report.md`](test-results/qa-crash-test-report.md) — UX2

## Motivation

Po załadowaniu lekcji przycisk "Wyślij" w czacie jest disabled. Staje się enabled dopiero po kliknięciu przycisku ćwiczenia. Może to dezorientować użytkowników którzy chcą zadać pytanie przed rozpoczęciem ćwiczenia.

## Solution

Przycisk "Wyślij" powinien być enabled od początku lekcji, lub powinien być jasny komunikat dlaczego jest disabled.

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/app/chat/chat.component.html` | Sprawdzić warunek `[disabled]="chatService.loading()"` — czy loading jest `true` na starcie lekcji |
| `src/app/chat/services/chat.service.ts` | Upewnić się że `loading` signal jest `false` po załadowaniu lekcji (przed pierwszym ćwiczeniem) |

## Kolejność implementacji

1. Sprawdzić stan `loading()` po `startLesson()` — czy pozostaje `true`?
2. Jeśli tak, zresetować `loading` do `false` po załadowaniu treści lekcji
3. Jeśli nie, dodać warunek w template: disabled tylko gdy loading lub brak wiadomości

## MVP

- Przycisk "Wyślij" jest enabled od początku lekcji
- Lub: jasny komunikat dlaczego jest disabled

## Done when

- "Wyślij" jest enabled po załadowaniu lekcji
- `npm test` succeeds

## Status

DONE — 2026-12-02

---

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

### P41: Utrata stanu lekcji po refreshie

**Źródło:** [`plans/qa-crash-test-report-phase2.md`](plans/qa-crash-test-report-phase2.md) — F1 (CRITICAL)
**Plan implementacji:** [`plans/p41-lesson-state-persistence.md`](plans/p41-lesson-state-persistence.md)
**Priorytet:** CRITICAL

## Rozwiązanie

Persystować stan sesji (DomainState, wiadomości czatu, metadane wątku) w nowej tabeli `session_state` w PostgreSQL, dostępnej przez endpointy `GET/PUT /api/chat/threads/:id/state`.

**Backend:** Nowa schema Drizzle `session_state`, endpointy GET/PUT/DELETE, rejestracja routera.
**Frontend:** Nowy `SessionStateService`, metody `saveState()`/`restoreSession()` w `ChatService`, próba restore w `AppPageComponent` przed `startLesson()`.

## Status

DONE — implemented 2026-12-01

---

### P42: Ukryć metronom (nie usuwać kodu)

**Źródło:** Testowanie 2026-12-01
**Plan:** [`plans/p42-hide-metronome.md`](plans/p42-hide-metronome.md)

## Motivation

Metronom na obecnym etapie nie pasuje do ekranu `/app`. Decyzja robocza: chwilowo ukryć, nie usuwać kodu ani funkcjonalności.

## Solution

W `app-page.component.html` zmienić `@if (!aiMode())` na `@if (false)` dla bloku metronomu. Komponent pozostaje zaimportowany — kod się kompiluje, łatwo przywrócić. Dodatkowo: divider i chat tylko w `@if (aiMode())` — bez czata jedna kolumna.

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/app/app-page/app-page.component.html` | `@if (!aiMode())` → `@if (false)` dla metronomu; divider wewnątrz `@if (aiMode())` |

## Status

DONE — implemented 2026-12-02

---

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

### P51: Puste miejsce obok metronomu — layout

**Źródło:** Testowanie 2026-12-01

## Motivation

Po wejściu do aplikacji część obszaru obok metronomu pozostaje pusta. Do rozwiązania: albo sensownie zagospodarować ten obszar, albo nie renderować pustego kontenera w DOM.

## Status

OPEN

---

### P52: Migracja API services z `firstValueFrom` + Promises na Observable + Signals

**Źródło:** Debug session 2026-12-01 — `withFetch()` + `firstValueFrom` powoduje zawieszenie UI przy `POST /api/auth/forgot-password`

## Motivation

System używa Signals (`signal<T>()`) jako podstawowego mechanizmu stanu, ale warstwa API używa `firstValueFrom` z RxJS do konwersji Observable → Promise. To tworzy mieszankę paradygmatów, która powoduje problemy z detekcją zmian w Angular `OnPush`:

1. `HttpClient` z `withFetch()` używa `fetch` API, które nie jest zintegrowane ze strefami Angulara
2. `firstValueFrom` konwertuje Observable na Promise
3. Gdy Promise się resolvuje, Angular nie wykrywa zmiany stanu komponentu
4. UI nie odświeża się — przycisk wisi w "Wysyłanie..." mimo że `this.sent = true` zostało ustawione

## Rozwiązanie

Przepisać warstwę API i komponenty na spójny model Signals:

1. **API services** — zwracają `Observable<T>` zamiast `Promise<T>` (usunąć `firstValueFrom`)
2. **Consuming services** — używają `toSignal()` lub `.subscribe()` do konsumpcji Observable
3. **Komponenty** — używają `signal<T>()` zamiast plain properties dla stanu UI

## Pliki do zmiany

### Faza 1: API Services (usunąć `firstValueFrom`, zwracać Observable)

| Plik | Metoda | Obecnie | Docelowo |
|------|--------|---------|----------|
| `src/app/services/auth-api.service.ts` | `register()` | `Promise<UserResponse>` | `Observable<UserResponse>` |
| `src/app/services/auth-api.service.ts` | `login()` | `Promise<UserResponse>` | `Observable<UserResponse>` |
| `src/app/services/auth-api.service.ts` | `logout()` | `Promise<void>` | `Observable<void>` |
| `src/app/services/auth-api.service.ts` | `getMe()` | `Promise<UserResponse \| null>` | `Observable<UserResponse \| null>` |
| `src/app/services/auth-api.service.ts` | `changePassword()` | `Promise<OkResponse>` | `Observable<OkResponse>` |
| `src/app/services/auth-api.service.ts` | `requestPasswordReset()` | `Promise<OkResponse>` | `Observable<OkResponse>` |
| `src/app/services/auth-api.service.ts` | `resetPassword()` | `Promise<OkResponse>` | `Observable<OkResponse>` |
| `src/app/services/credentials-api.service.ts` | `saveOpenRouterKey()` | `Promise<void>` | `Observable<void>` |
| `src/app/services/credentials-api.service.ts` | `getOpenRouterStatus()` | `Promise<CredentialsStatus>` | `Observable<CredentialsStatus>` |
| `src/app/services/credentials-api.service.ts` | `deleteOpenRouterKey()` | `Promise<void>` | `Observable<void>` |
| `src/app/services/progress-api.service.ts` | `getProgress()` | `Promise<...>` | `Observable<...>` |
| `src/app/services/progress-api.service.ts` | `getLessonProgress()` | `Promise<...>` | `Observable<...>` |
| `src/app/services/progress-api.service.ts` | `updateLessonProgress()` | `Promise<void>` | `Observable<void>` |
| `src/app/services/progress-api.service.ts` | `saveExerciseResult()` | `Promise<void>` | `Observable<void>` |
| `src/app/services/progress-api.service.ts` | `getExerciseHistory()` | `Promise<...>` | `Observable<...>` |

### Faza 2: Consuming Services (przepisać na Signals)

| Plik | Zmiana |
|------|--------|
| `src/app/auth/auth.service.ts` | `register/login/logout/checkSession` → subskrybują Observable; `loading` signal już jest, dodać `result` signal |
| `src/app/services/progress.service.ts` | Wszystkie metody → subskrybują Observable zamiast `await` |

### Faza 3: Komponenty (Signals zamiast plain properties)

| Plik | Zmiana |
|------|--------|
| `src/app/auth/forgot-password/forgot-password.component.ts` | `sent`, `sending`, `error` → `signal()`; `onSubmit()` → subskrybuje Observable |
| `src/app/auth/login/login.component.ts` | Stan formularza → `signal()` |
| `src/app/auth/register/register.component.ts` | Stan formularza → `signal()` |
| `src/app/auth/change-password/change-password.component.ts` | Stan formularza → `signal()` |
| `src/app/auth/reset-password/reset-password.component.ts` | Stan formularza → `signal()` |
| `src/app/settings/settings.component.ts` | Stan formularza → `signal()` |

### Faza 4: Testy (aktualizacja)

| Plik | Zmiana |
|------|--------|
| Wszystkie `*.spec.ts` dla powyższych | Mocki Observable zamiast Promise; asercje na Signal zamiast plain properties |

## Kolejność implementacji

1. **Faza 1** — API services: usunąć `firstValueFrom`, zwracać `Observable<T>` bezpośrednio
2. **Faza 2** — `AuthService` i `ProgressService`: przestawić na subskrypcję Observable
3. **Faza 3** — Komponenty auth: `signal()` dla stanu, subskrypcja zamiast `await`
4. **Faza 4** — Testy: dostosować do nowego API
5. **Weryfikacja** — `npm run build`, `npm test`, manualne testy wszystkich flowów auth

## MVP

- `POST /api/auth/forgot-password` nie wisi — UI odświeża się poprawnie
- Wszystkie flowy auth (login, register, change-password, reset-password) działają z Signals
- `npm run build` succeeds
- `npm test` succeeds

## Done when

- Żaden serwis API nie używa `firstValueFrom`
- Wszystkie komponenty auth używają `signal<T>()` dla stanu UI
- Przycisk "Wyślij link" w forgot-password nie wisi w "Wysyłanie..."
- Wszystkie testy przechodzą

## Status

DONE — 2026-12-02

---

### P53: Beta badge w headerze

**Źródło:** [`plans/beta-badge-header.md`](plans/beta-badge-header.md)

## Motivation

Brak wizualnego oznaczenia fazy beta przy logo w headerze. Użytkownik nie ma informacji, że projekt jest w fazie beta, a nie stabilnej wersji.

## Solution

Dodać `<span class="app-brand__badge">Beta</span>` za nazwą logo w headerze, z stylami pill (zaokrąglony, kolor akcentu, biały tekst, uppercase).

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/app/header/header.component.html` | Dodać `.app-brand__badge` wewnątrz `.app-brand` |
| `src/app/header/header.component.scss` | Dodać style dla badge'a |

## Status

DONE — 2026-12-02 (branch: `feature/beta-badge-header`, merge: `master`)

---

### P54: Smoke test suite E2E (8 spec files, 31 testów)

**Źródło:** [`plans/smoke-test-plan.md`](plans/smoke-test-plan.md)

## Motivation

Aplikacja nie miała żadnych E2E testów poza jednym testem exercise-feedback. Brakowało zabezpieczenia przed regresją na krytycznych ścieżkach — auth, główny szkielet UI, kluczowi aktorzy (scale, chord, interval, shape, compare) oraz strona ustawień.

## Solution

Dodano 8 smoke testów E2E (31 testów) z story documents, page objects i helperem auth. Testy są prawdziwymi E2E — przechodzą przez UI (klikanie, dropdowny, formularze), nie używają `page.evaluate()`. Jedyny mock: `GET /api/me` do bypassu auth guard.

## Pliki

| Kategoria | Pliki |
|-----------|-------|
| Smoke specs | `e2e/smoke/001-auth-navigation.spec.ts` — `008-settings.spec.ts` |
| Story docs | `e2e/stories/STORY-001-auth-navigation.md` — `STORY-008-settings.md` |
| Page Object | `e2e/pages/app-shell.page.ts` (LoginPage + AppShellPage) |
| Helper | `e2e/helpers/auth.helper.ts` |
| Plan | `plans/smoke-test-plan.md` |

## Status

DONE — 2026-12-04 (branch: `feature/smoke-tests`, merge: `master`)