# Changelog

## [0.16.0] — 2026-12-06

### Added
- **P54: Smoke test suite E2E** — 8 smoke testów (31 testów) pokrywających krytyczne ścieżki: auth & navigation (9 testów), app shell (8), scale display (3), chord display (2), interval display (2), shape display (2), compare mode (2), settings (3). Page Objects (`AppShellPage`, `LoginPage`), helper auth (`mockAuthResponse`). Story documents dla każdego testu. Testy są prawdziwymi E2E przez UI, bez `page.evaluate()`. ([`plans/smoke-test-plan.md`](plans/smoke-test-plan.md))
- **P22: Wynik ćwiczenia na gryfie** — po submisie ćwiczenia gryf pokazuje kolorowe markery feedbacku: zielone (poprawne), czerwone (błędne), pomarańczowe (pominięte). Panel podsumowania nad gryfem z liczbami i przyciskami "Kontynuuj" (czyści feedback) / "Spróbuj ponownie" (restartuje ćwiczenie). Tooltipy dla markerów feedbacku. ([`plans/exercise-result-on-fretboard.md`](plans/exercise-result-on-fretboard.md))
- **P41: Utrata stanu lekcji po refreshie** — persystencja stanu sesji w `session_state` (PostgreSQL). Backend: schema Drizzle + endpointy GET/PUT/DELETE `/api/chat/threads/:id/state`. Frontend: `SessionStateService`, auto-zapis z debounce 2s w `ChatService`, próba restore w `AppPageComponent` przed `startLesson()`. ([`plans/p41-lesson-state-persistence.md`](plans/p41-lesson-state-persistence.md))
- **P42: Ukryć metronom** — metronom ukryty (`@if (false)` w szablonie), kod pozostaje nienaruszony. Layout bottom-panelu: divider i chat tylko w AI mode — bez czata jedna kolumna. ([`plans/p42-hide-metronome.md`](plans/p42-hide-metronome.md))
- **P53: Beta badge w headerze** — dodano wizualny znacznik `[BETA]` przy logo w headerze (pill, kolor akcentu, uppercase). ([`plans/beta-badge-header.md`](plans/beta-badge-header.md))

### Changed
- **P24: Polski język interfejsu** — ujednolicono język UI na polski przy użyciu `@angular/localize`. Wszystkie kontrolki na `/app` (toolbox, range toolbar, legenda, landing page, header, string toggle) przetłumaczone. Terminy gitarowe (bend, slide, fret, interval names) i brand "Guitar Neck UI" pozostają angielskie. `pl-PL` jako source locale. ([`plans/p24-i18n-polish-interface.md`](plans/p24-i18n-polish-interface.md))
- **P52: Migracja API services z `firstValueFrom` + Promises na Observable + Signals** — usunięto `firstValueFrom` ze wszystkich API services (`AuthApiService`, `CredentialsApiService`, `ProgressApiService`); metody zwracają `Observable<T>`. `AuthService` i `ProgressService` subskrybują Observable zamiast `await`. Komponenty auth używają `signal<T>()` zamiast plain properties. Auth guard zwraca `Observable<boolean | UrlTree>`. ([`plans/p52-api-observable-signals.md`](plans/p52-api-observable-signals.md))
- **BACKLOG cleanup** — usunięto wszystkie DONE itemy (P12, P17, P18, P19, P21, P31, P32, P33, P36, P39, P40, P20, P22, P24, P34, P35, P41, P42, P52, P53, P54) — przeniesione do odpowiednich wersji w CHANGELOG.

### Fixed
- **P34: Niejednoznaczne etykiety strun E (niskie E vs wysokie E)** — dodano mapowanie `STRING_LABELS` w `StringToggleComponent` i `FreatboardComponent`: struna 1 (cienkie E) oznaczona jako "E (wysokie)", struna 6 (grube E) jako "E (niskie)". Zaktualizowano `aria-label`, `title` oraz widoczne etykiety na gryfie. ([`BACKLOG.md`](BACKLOG.md))
- **P20: enabledStrings — brak walidacji w selectNote i UI** — dodano walidację `enabledStrings` w `ExerciseService.selectNote()` (zwraca `INVALID_POSITION` dla wyłączonych strun), dodano check `enabledStrings` w `FreatboardComponent.isPhysicalPositionInRange()` (zwraca `false` dla wyłączonych strun), zaktualizowano opisy `enabledStrings` w Zod schematach (`setViewSchema`, `startExerciseSchema`) z mapowaniem indeksów (0=struna 1 ... 5=struna 6). ([`plans/p20-enabledstrings-validation.md`](plans/p20-enabledstrings-validation.md))
- **P35: Przycisk "Wyślij" wyłączony przy starcie lekcji** — dodano `ready` signal w `ChatService` oddzielający gotowość czatu od stanu ładowania. Przycisk "Wyślij" jest enabled od momentu załadowania treści lekcji. Wiadomości wysłane podczas odpowiedzi agenta są kolejkowane i automatycznie wysyłane po zakończeniu strumienia. ([`plans/p35-send-button-disabled-on-lesson-start.md`](plans/p35-send-button-disabled-on-lesson-start.md))

---

## Unreleased

### Fixed
- **P57: Follow-upy po P55 — 4 bugfixy + poprawka testu 9.7** — `LessonChatService.send()` przekazuje `onInterrupt` (również dla wiadomości z kolejki). `ngAfterViewInit()` czyści aktywny serwis tylko gdy brak zarówno `action` jak i `lesson`. `FreeChatService.send()` czeka na `startOrResume()` przed sprawdzeniem `loading()`. BE: owner check dla pierwszego zapisu `session_state` (sprawdza `chat_threads.userId`). ([`plans/verify-code-review-2026-12-09.md`](archived-plans_2026-12-09.zip))
- **Przycisk "Wyślij" zablokowany w lekcji** — `tryRestoreSession()` nie ustawiało `ready` na `true` (przycisk pozostawał zablokowany po przywróceniu sesji). `startLesson()` nie ustawiało `ready` na `true` przy błędzie fetch. Brak `await` przed `startLesson()` w `ngOnInit`. ([`plans/debug-send-button.md`](archived-plans_2026-12-02.zip))

### Added
- **E2E: Test 9.7 — pełna weryfikacja Thread Separation** — nowy test regression weryfikujący osobne threadId i lessonMode dla lekcji i Free Chata. Scenariusz: lekcja → logo → Skale i akordy → Czat AI → wyślij "Pokaż D-dur". Nowe Page Objecty: `LandingPage`. Nowy helper: `mockChatApi()` (przechwytywanie żądań `/api/chat`). ([`e2e/regression/009-thread-separation-full.spec.ts`](e2e/regression/009-thread-separation-full.spec.ts), [`plans/e2e-test-thread-separation-full.md`](plans/e2e-test-thread-separation-full.md))
- **P43: Cowboy chords — niekompletna lista + barre viz** — audyt kształtów, pełna lista open chords, design wizualizacji barre. ([`BACKLOG.md`](BACKLOG.md))
- **P55: Thread Separation — rozdzielenie Free Chat i Lesson** — podział `ChatService` na `FreeChatService` i `LessonChatService` z osobnymi threadId i messages. Fix przycisku „Wyślij" (usunięto `ready` z blokady, `[disabled]="!query.trim()"`). Przycisk „Wyczyść czat" z alertem. Auto-wybór FreeChatService po toggle AI w headerze. `findFreeChatThread()` w `SessionStateService`. ADR 0011. ([`plans/lesson-chat-separation.md`](plans/lesson-chat-separation.md))
- **P44: `.bottom-panel__scale-info` redesign** — analiza UX panelu: co stale, co zależne od trybu, co przy braku skali/akordu. ([`BACKLOG.md`](BACKLOG.md))
- **P45: Brak przejścia z `/app` do lekcji** — dodać wejście do Lesson Mode z `/app`; fix: czyścić stan przy starcie lekcji. ([`BACKLOG.md`](BACKLOG.md))
- **P46: `Wyczyść widok` w outputcie modela** — rozdzielić internal tool calls, UI actions i user-facing suggestions. ([`BACKLOG.md`](BACKLOG.md))
- **P47: Feedback podczas generowania AI** — streaming, statusy (thinking/using tool/generating), skeleton loading, tool calls. ([`BACKLOG.md`](BACKLOG.md))
- **P48: Research chat UI framework** — ocena gotowych rozwiązań Angular/AI/chat przed dalszym rozwojem własnego. ([`BACKLOG.md`](BACKLOG.md))
- **P49: `Practice ideas` — decyzja o przyszłości** — usunąć / zostawić / włączyć do lekcji. ([`BACKLOG.md`](BACKLOG.md))
- **P50: Dwie ścieżki zmiany hasła — decyzja UX** — `/change-password` vs Settings. ([`BACKLOG.md`](BACKLOG.md))
- **P51: Puste miejsce obok metronomu — layout** — zagospodarować lub nie renderować pustego kontenera. ([`BACKLOG.md`](BACKLOG.md))

### Cleanup
- **Plans archived** — 5 completed plans archived to [`archived-plans_2026-12-02.zip`](archived-plans_2026-12-02.zip). Documentation fixes: README.md Angular 19→22, PRODUCT_OVERVIEW.md Planowany Rozwój updated, CHANGELOG.md broken link fixed.

## [0.15.0] — 2026-11-30

### Fixed
- **P39: CHROMA_MAP enharmonic equivalents** — dodano brakujące enharmoniczne odpowiedniki do `CHROMA_MAP` w [`note-utils.ts`](src/app/shared/note-utils.ts): pojedyncze znaki (`E#`, `B#`), podwójne krzyżyki (`C##`–`B##`) i podwójne bemole (`Cbb`–`Bbb`). Skale z wieloma znakami (C# dur, F# dur, D# dur) wyświetlają teraz poprawne kolory interwałów. ([`BACKLOG.md`](BACKLOG.md))

### Fixed
- **P36: Cursor:pointer tylko w exercise mode** — usunięto mylący `cursor: pointer` z markerów gryfu w trybie show (non-exercise). Domyślny kursor dla nieklikalnych kropek, `cursor: pointer` tylko w exercise mode dla `.fretboard__dot--exercise-selected` i `.fretboard__dot--exercise-hidden`. Dodana klasa `.fretboard__dot--non-interactive` ([`src/app/freatboard/freatboard.component.scss`](src/app/freatboard/freatboard.component.scss), [`src/app/freatboard/freatboard.component.html`](src/app/freatboard/freatboard.component.html))

### Updated (BACKLOG cleanup)
- **P21: Markdown rendering** — oznaczony jako DONE (był już zaimplementowany od v0.14.0, BACKLOG nieaktualny)
- **P31: Angular NG0955 track duplicates** — oznaczony jako DONE (wszystkie `@for` używają `track $index`)
- **P32: Angular NG0956 track by identity** — oznaczony jako DONE (chat component używa `track $index`)
- **P33: Favicon 404** — oznaczony jako DONE (plik istnieje, konfiguracja poprawna, HTTP 200 na produkcji)

### Changed
- **P36: Fretboard dot cursor** — `cursor: pointer` usunięty z `.fretboard__selected` i `.fretboard__dot--exercise-hidden` w CSS; dodany warunkowo tylko dla exercise mode

---

## [0.14.0] — 2026-10-13

All notable changes to the **Guitar Neck UI** project are documented in this file.

Format oparty na [Keep a Changelog](https://keepachangelog.com/),
a projekt stosuje [Semantic Versioning](https://semver.org/).

---

## [0.14.0] — 2026-10-13

### Added
- **P18: DomainService registry→switch + split ExerciseService** — `Map` + `register*Handlers()` zastąpione `switch` na polu dyskryminatora w [`DomainService.execute()`](src/app/domain/domain.service.ts:52) i [`query()`](src/app/domain/domain.service.ts:77); logika exercise wydzielona do nowego [`ExerciseService`](src/app/domain/exercise.service.ts) (start/submit/select/deselect), DomainService tylko deleguje; 19 testów jednostkowych w [`exercise.service.spec.ts`](src/app/domain/exercise.service.spec.ts) ([`BACKLOG.md`](BACKLOG.md:348))
- **P40: Nowe endpointy auth (zmiana/reset hasła)** — `changePassword()` (PUT `/api/auth/password`), `requestPasswordReset()` (POST `/api/auth/forgot-password`), `resetPassword()` (POST `/api/auth/reset-password`) w [`AuthApiService`](src/app/services/auth-api.service.ts) i [`AuthService`](src/app/auth/auth.service.ts) ([`BACKLOG.md`](BACKLOG.md:1202))
- **`authGuard`** — sprawdza sesję via `GET /api/me` przed wejściem na `/app` i `/settings`, redirect do `/login` przy 401 ([`src/app/auth/auth.guard.ts`](src/app/auth/auth.guard.ts))
- **Strona `/forgot-password`** — formularz email → zawsze komunikat sukcesu z jasnymi kolejnymi krokami (ochrona przed enumeracją emaili) + wskazówka, że w trybie deweloperskim link jest logowany w konsoli backendu; link "Zapomniałem hasła?" na loginie ([`src/app/auth/forgot-password/forgot-password.component.ts`](src/app/auth/forgot-password/forgot-password.component.ts))
- **Strona `/reset-password?token=`** — nowe hasło + potwierdzenie; obsługa `Invalid or expired token` (stan "link wygasł" + przycisk "Wyślij nowy link"); po sukcesie redirect na `/login?passwordChanged=1` (zgodnie ze spec: "redirect na login z informacją") ([`src/app/auth/reset-password/reset-password.component.ts`](src/app/auth/reset-password/reset-password.component.ts))
- **Strona `/change-password`** — dedykowana, chroniona strona zmiany hasła (`currentPassword` + `newPassword` + potwierdzenie, obsługa 401), link w menu nagłówka; widoczny komunikat "✅ Hasło zostało zmienione." po sukcesie ([`src/app/auth/change-password/change-password.component.ts`](src/app/auth/change-password/change-password.component.ts))
- **Login: baner sukcesu** — po zmianie/resecie hasła (`?passwordChanged=1`) login pokazuje "Hasło zostało zmienione. Zaloguj się nowym hasłem." ([`src/app/auth/login/login.component.ts`](src/app/auth/login/login.component.ts))
- **Sekcja "Zmień hasło" w Settings** — obecne + nowe hasło z walidacją FE, obsługa 401 z komunikatem backendu ([`src/app/settings/settings.component.ts`](src/app/settings/settings.component.ts))
- **Progress wiring** — `ChatService` wysyła `PUT /api/progress/:lessonId` (status `in_progress`) na starcie lekcji oraz `POST /api/progress/exercises/result` po zgłoszeniu ćwiczenia ([`src/app/chat/services/chat.service.ts`](src/app/chat/services/chat.service.ts))
- **Testy** — `auth-api.service.spec.ts`, `auth.service.spec.ts`, `auth.guard.spec.ts`, `forgot-password.component.spec.ts`, `reset-password.component.spec.ts`, `change-password.component.spec.ts`, `settings.component.spec.ts`; rozszerzony `chat.service.spec.ts` o progress reporting

### Changed
- **`app.routes.ts`** — dodane route `/forgot-password`, `/reset-password` i `/change-password`; `authGuard` na `/app`, `/settings`, `/change-password` ([`src/app/app.routes.ts`](src/app/app.routes.ts))
- **`header.component.html`** — link "Zmień hasło" w menu użytkownika ([`src/app/header/header.component.html`](src/app/header/header.component.html))

---

## [0.13.0] — 2026-10-05

### Added
- **UX Audit 2026-10-05** — pełny audyt UX/UI 10 problemów, rozpiskę zadań do obu repozytoriów ([`plans/ux-ui-audit-2026-10-05.md`](plans/ux-ui-audit-2026-10-05.md))
- **P21: Renderowanie Markdown w AI** — plan w [`BACKLOG.md`](BACKLOG.md:434)
- **P22: Wynik ćwiczenia na gryfie** — plan w [`BACKLOG.md`](BACKLOG.md:477) + [`plans/exercise-result-on-fretboard.md`](plans/exercise-result-on-fretboard.md)
- **P23: Wejście do gryfu z home** — plan w [`BACKLOG.md`](BACKLOG.md:510)
- **P24: Język kontrolek na polski** — plan w [`BACKLOG.md`](BACKLOG.md:549)
- **P25: Czytelność markerów i legenda** — plan w [`BACKLOG.md`](BACKLOG.md:588)
- **P26: Lekcja jako sekwencja** — plan w [`BACKLOG.md`](BACKLOG.md:627) + [`plans/lesson-sequence-redesign.md`](plans/lesson-sequence-redesign.md)
- **P27: Spójność wizualna auth** — plan w [`BACKLOG.md`](BACKLOG.md:658)
- **P28: Wykorzystanie powierzchni czatu** — plan w [`BACKLOG.md`](BACKLOG.md:695)
- **P29: Typografia i hierarchia** — plan w [`BACKLOG.md`](BACKLOG.md:728)
- **P30: Mobile redesign** — plan w [`BACKLOG.md`](BACKLOG.md:761) + [`plans/mobile-redesign.md`](plans/mobile-redesign.md)
- **Backend: Markdown content type** — plan w [`C:\code\Guitar-neck-app\guitar-neck-agent\BACKLOG.md`](file:///C:/code/Guitar-neck-app/guitar-neck-agent/BACKLOG.md)
- **Backend: Struktura lekcji jako sekwencja** — plan w [`C:\code\Guitar-neck-app\guitar-neck-agent\BACKLOG.md`](file:///C:/code/Guitar-neck-app/guitar-neck-agent/BACKLOG.md)
- **Crash Test 2026-10-05** — raport z testów eksploracyjnych, 8 znalezionych problemów ([`test-results/qa-crash-test-report.md`](test-results/qa-crash-test-report.md))
- **P31: Angular NG0955 duplicate track keys** — plan w [`BACKLOG.md`](BACKLOG.md:834)
- **P32: Angular NG0956 track by identity** — plan w [`BACKLOG.md`](BACKLOG.md:877)
- **P33: Brakujące favicon.ico** — plan w [`BACKLOG.md`](BACKLOG.md:914)
- **P34: Niejednoznaczne etykiety strun E** — plan w [`BACKLOG.md`](BACKLOG.md:947)
- **P35: Przycisk Wyślij wyłączony w lekcji** — plan w [`BACKLOG.md`](BACKLOG.md:982)
- **P36: Brak feedbacku przy klikaniu nut** — plan w [`BACKLOG.md`](BACKLOG.md:1015)
- **P37: AI Chat button text mismatch** — plan w [`BACKLOG.md`](BACKLOG.md:1048)
- **P38: Nieobserwowalne requesty AI Chat** — plan w [`BACKLOG.md`](BACKLOG.md:1077)

### Fixed
- **P37: AI Chat button text mismatch** — dodano `<span class="ai-toggle__label">AI Chat</span>` obok SVG w przycisku, usunięto fixed width/height z `.ai-toggle` w SCSS, text content przycisku to teraz "AI Chat" zgodny z `aria-label` ([`BACKLOG.md`](BACKLOG.md) → DONE, [`src/app/header/header.component.html`](src/app/header/header.component.html:36))

---

## [0.12.0] — 2026-10-04

### Added
- **Immutable FretboardSnapshot (P12)** — pełny refactor stanu gryfu: `FretboardSnapshot` value object, `GuitarNote` jako immutable interface, `FretboardStateService` jako snapshot store z `signal<FretboardSnapshot | null>` ([`BACKLOG.md`](BACKLOG.md:1))
- **Exercise system** — `ExerciseService`, `ExerciseValidatorService`, `ExerciseTask`/`ExerciseResult` w DomainState, klikalny pusty gryf w exercise mode, blokada kontrolek (range, string toggle, toolbox) ([`plans/fix-exercise-display.md`](plans/fix-exercise-display.md), [`plans/fix-5-blockers-plan.md`](plans/fix-5-blockers-plan.md))
- **Lesson system** — `LessonRegistryService`, `ChatService.startLesson()`, ładowanie lekcji z `src/assets/lessons/`, wykrywanie `?lesson=` query param w `AppPageComponent` ([`plans/lesson-system-implementation-plan.md`](plans/lesson-system-implementation-plan.md))
- **Chat auto-scroll** — `#scrollAnchor` + `scrollIntoView()` w `effect()` ([`plans/chat-history-and-scroll.md`](plans/chat-history-and-scroll.md))
- **Clickable action tags** — `[[action:...|...]]` format w wiadomościach AI, `parseActionTags()`, `handleAction()` ([`plans/clickable-action-tags-mvp.md`](plans/clickable-action-tags-mvp.md))
- **Clickable command history** — `domainCommands` w `ChatMessage`, chipy historii pod wiadomościami, `restoreHistory()` ([`plans/chat-history-and-scroll.md`](plans/chat-history-and-scroll.md))
- **Landing page** — hero section, feature cards z click-to-action, lista lekcji, auth CTA ([`plans/landing-page-plan.md`](plans/landing-page-plan.md))
- **Feature card actions** — klikalne karty na landing page przekierowują do `/app?action=...`, `AppPageComponent.ngAfterViewInit()` dispatchuje odpowiednią akcję ([`plans/ui-adjustments-after-backend.md`](plans/ui-adjustments-after-backend.md))
- **Back navigation** — link "← Powrót do strony głównej" na login/register ([`plans/ui-adjustments-after-backend.md`](plans/ui-adjustments-after-backend.md))

### Changed
- **DomainService** — registry pattern → switch dispatch w `execute()` i `query()` ([`plans/domain-service-refactor-plan.md`](plans/domain-service-refactor-plan.md))
- **Exercise logic** — wydzielona z `DomainService` do `ExerciseService` (`startExercise`, `submitExercise`, `selectNote`, `deselectNote`) ([`plans/domain-service-refactor-plan.md`](plans/domain-service-refactor-plan.md))
- **`AgentApiService`** — rozbity na 4 dedykowane serwisy: `ChatApiService`, `AuthApiService`, `CredentialsApiService`, `ProgressApiService` ([`plans/refactor-after-review.md`](plans/refactor-after-review.md))
- **Auth HTTP** — dodany `authInterceptor` z `withCredentials: true` dla wszystkich requestów przez `HttpClient` ([`plans/refactor-after-review.md`](plans/refactor-after-review.md))
- **Login/Register/Settings** — przeniesione z inline template + styles do osobnych `.html` i `.scss` ([`plans/refactor-after-review.md`](plans/refactor-after-review.md))
- **`ChatService`** — `send()`/`sendRaw()` używają wspólnego `processStream()` z opcjami `showUserInput`/`showAssistantOutput` ([`plans/fix-5-blockers-plan.md`](plans/fix-5-blockers-plan.md))
- **Landing page** — usunięty formularz API key (przeniesiony do Settings), zastąpiony linkiem do konfiguracji ([`plans/ui-adjustments-after-backend.md`](plans/ui-adjustments-after-backend.md))
- **`FretboardNoteQueryService`** — dodana `getNoteAtPhysicalPosition()` dla exercise mode ([`plans/fix-5-blockers-plan.md`](plans/fix-5-blockers-plan.md))
- **`ExerciseValidatorService`** — dodana obsługa `expectedPositions` dla walidacji kompletności ([`plans/fix-5-blockers-plan.md`](plans/fix-5-blockers-plan.md))

### Fixed
- **Asset path mismatch** — `lessons/interwały.md` przeniesiony do `src/assets/lessons/interwaly.md` (ASCII-safe), dodana obsługa 404 w `ChatService.startLesson()` ([`plans/fix-5-blockers-plan.md`](plans/fix-5-blockers-plan.md))
- **Exercise mode display** — pusty gryf na starcie ćwiczenia (brak starych markerów), klikalne niewidoczne pozycje, blokada kontrolek ([`plans/fix-exercise-display.md`](plans/fix-exercise-display.md))
- **`sendRaw()`** — odpowiedź AI jest teraz widoczna w czacie (wspólny `processStream()`) ([`plans/fix-5-blockers-plan.md`](plans/fix-5-blockers-plan.md))
- **Exercise completeness** — `missingCount`/`missingPositions` w `ExerciseResult` dla "znajdź wszystkie" ([`plans/fix-5-blockers-plan.md`](plans/fix-5-blockers-plan.md))
- **Jasmine dependencies** — usunięte nieużywane `@types/jasmine` i `jasmine-core` z `package.json` ([`plans/fix-vitest-jasmine-inconsistency.md`](plans/fix-vitest-jasmine-inconsistency.md))

### Removed
- **`AgentApiService`** — zastąpiony przez `ChatApiService`, `AuthApiService`, `CredentialsApiService`, `ProgressApiService` ([`plans/refactor-after-review.md`](plans/refactor-after-review.md))
- **`registerCommandHandlers()`/`registerQueryHandlers()`** — zastąpione przez switch w `DomainService` ([`plans/domain-service-refactor-plan.md`](plans/domain-service-refactor-plan.md))

---

## [0.11.0] — 2026-09-30

### Added
- **Frontend Integration (P17)** — pełna warstwa konta użytkownika: auth, credentials OpenRouter, progress tracking ([`BACKLOG.md`](BACKLOG.md:193))
- **`AuthService`** — `login()`, `register()`, `logout()`, `checkSession()`, `user` signal ([`src/app/auth/auth.service.ts`](src/app/auth/auth.service.ts))
- **`authInterceptor`** — dodaje `withCredentials: true` do wszystkich requestów HTTP ([`src/app/auth/auth.interceptor.ts`](src/app/auth/auth.interceptor.ts))
- **Login/Register components** — formularze z walidacją, przekierowaniem do `/app` ([`src/app/auth/login/login.component.ts`](src/app/auth/login/login.component.ts), [`src/app/auth/register/register.component.ts`](src/app/auth/register/register.component.ts))
- **`SettingsComponent`** — strona ustawień z zapisem/usunięciem klucza OpenRouter ([`src/app/settings/settings.component.ts`](src/app/settings/settings.component.ts))
- **`CredentialsApiService`** — `saveOpenRouterKey()`, `getOpenRouterStatus()`, `deleteOpenRouterKey()` ([`src/app/services/credentials-api.service.ts`](src/app/services/credentials-api.service.ts))
- **`ProgressService`** + **`ProgressApiService`** — odczyt/zapis progresu lekcji i wyników ćwiczeń ([`src/app/services/progress.service.ts`](src/app/services/progress.service.ts), [`src/app/services/progress-api.service.ts`](src/app/services/progress-api.service.ts))
- **`ChatApiService`** — nowa warstwa API dla chatu z `credentials: 'include'` i `environment.apiUrl` ([`src/app/services/chat-api.service.ts`](src/app/services/chat-api.service.ts))
- **Header** — user menu z emailem, linkiem do ustawień, przyciskami login/logout/rejestracja ([`src/app/header/header.component.html`](src/app/header/header.component.html))
- **Landing page** — auth CTA (Create Account / Sign In) dla niezalogowanych użytkowników ([`src/app/landing-page/landing-page.component.html`](src/app/landing-page/landing-page.component.html))

### Changed
- **`ChatService`** — wysyła `domainState` w body requestu do backendu ([`src/app/chat/services/chat.service.ts`](src/app/chat/services/chat.service.ts:95))
- **`app.config.ts`** — dodany `authInterceptor` do `provideHttpClient` ([`src/app/app.config.ts`](src/app/app.config.ts:11))
- **`app.routes.ts`** — dodane route dla `/login`, `/register`, `/settings` ([`src/app/app.routes.ts`](src/app/app.routes.ts:15-25))
- **`environment.ts`/`environment.prod.ts`** — dodane `apiUrl` ([`src/environments/environment.ts`](src/environments/environment.ts:4))

---

## [0.10.0] — 2026-09-19

### Added
- **`ShowIntervalsCommand`** — new domain command accepting `rootNote: string` + `intervals: string[]` for showing multiple intervals in one logical view ([`src/app/domain/commands.ts`](src/app/domain/commands.ts:66))
- **`TonalFacadeService.transposeNote()`** — delegates to `@tonaljs/note.transposeBy()` for proper enharmonic spelling, replaces custom `spellNote()` in DomainService ([`src/app/services/tonal-facade.service.ts`](src/app/services/tonal-facade.service.ts:93))
- **`DomainValidator.validateIntervals()`** — validates interval arrays (empty, invalid entries) ([`src/app/domain/domain-validator.ts`](src/app/domain/domain-validator.ts:134))
- **`show_intervals` agent tool** — replaces `show_interval`; accepts `intervals: string[]` for single or multiple intervals ([`src/app/chat/tools/domain-tools.ts`](src/app/chat/tools/domain-tools.ts:116))

### Changed
- **`handleShowInterval()` → `applyShowIntervals()`** — single implementation for all interval display; `ShowIntervalCommand` removed, Toolbox and chat now emit `show-intervals` ([`src/app/domain/domain.service.ts`](src/app/domain/domain.service.ts:162))
- **Toolbox** — emits `{ type: 'show-intervals', intervals: [symbol] }` instead of `show-interval` ([`src/app/toolbox/toolbox-builder.component.ts`](src/app/toolbox/toolbox-builder.component.ts:115))
- **Chat action tag** — `show-interval` tag maps to `show-intervals` DomainCommand ([`src/app/chat/chat.component.ts`](src/app/chat/chat.component.ts:96))

### Removed
- **`ShowIntervalCommand`** — removed from `DomainCommand` union; all consumers migrated to `ShowIntervalsCommand` ([`src/app/domain/commands.ts`](src/app/domain/commands.ts))
- **`show_interval` agent tool** — replaced by `show_intervals` ([`src/app/chat/tools/domain-tools.ts`](src/app/chat/tools/domain-tools.ts))
- **`spellNote()` usage in DomainService** — replaced by `TonalFacadeService.transposeNote()` ([`src/app/domain/domain.service.ts`](src/app/domain/domain.service.ts))

---

## [0.9.0] — 2026-09-04

### Changed
- **Angular 18 → 22** — all `@angular/*` packages updated to `^22.1.5`, TypeScript to `^6.0.3`, `@angular/build` to `^22.1.7` ([`package.json`](package.json:16-23))
- **`ChangeDetectionStrategy.OnPush`** — all 12 components now use OnPush (previously mixed)
- **`BehaviorSubject` → `signal()`** — `DomainService`, `FretboardStateService`, `PatternBuilderService`, `MarkerRoleService`, `ToolboxBuilderComponent`, `HomePageComponent` migrated to signals ([`src/app/domain/domain.service.ts`](src/app/domain/domain.service.ts:32), [`src/app/services/fretboard-state.service.ts`](src/app/services/fretboard-state.service.ts:18-24))
- **`@Input`/`@Output` → `input()`/`output()`** — `FreatboardComponent`, `ToolboxBuilderComponent`, `DropdownComponent`, `RangeToolbarComponent`, `StringToggleComponent` migrated to signal-based inputs/outputs ([`src/app/freatboard/freatboard.component.ts`](src/app/freatboard/freatboard.component.ts:24-25))
- **Test runner** — migrated from Karma to Vitest (`@angular/build:unit-test` with `"runner": "vitest"`)
- **`appRef.tick()` removed** — no longer needed with signals-based change detection ([`src/app/home-page/home-page.component.ts`](src/app/home-page/home-page.component.ts))

### Removed
- `ApplicationRef` dependency from `HomePageComponent`
- `BehaviorSubject` from all services
- Karma configuration (replaced by Vitest)

---

## [0.8.0] — 2026-08-29

### Added
- Tonal.js integration — local music theory engine replaces backend API ([`src/app/services/tonal-facade.service.ts`](src/app/services/tonal-facade.service.ts))
- `FretboardNoteQueryService` — query helper for fretboard note lookups ([`src/app/services/fretboard-note-query.service.ts`](src/app/services/fretboard-note-query.service.ts))
- `PatternBuilderService` — builds PatternInfo for UI display ([`src/app/services/pattern-builder.service.ts`](src/app/services/pattern-builder.service.ts))
- `FretboardDisplayService` — CSS class decision layer for markers ([`src/app/services/fretboard-display.service.ts`](src/app/services/fretboard-display.service.ts))
- `ToolboxBuilderComponent` from `src/app/toolbox/` — new toolbox form (selector `app-toolbox-builder`)
- `FretboardCommand` event type for toolbox → UI communication
- Fallback resolution for exotic scales/chords not in Tonal.js ([`src/app/services/tonal-facade.service.ts`](src/app/services/tonal-facade.service.ts))
- `tonal-adapter.ts` — pattern name mapping (UI → Tonal) and interval name mapping ([`src/app/shared/tonal-adapter.ts`](src/app/shared/tonal-adapter.ts))
- `MusicSelection` domain abstraction — unified model for scale/chord/note/custom selection state ([`src/app/shared/model/music-selection.ts`](src/app/shared/model/music-selection.ts))

### Changed
- `AppMode` values: `'idle' | 'scale' | 'scale-chord'` → `'custom-pattern' | 'scale-or-chord' | 'scale-chord'` ([`src/app/app-state.service.ts`](src/app/app-state.service.ts:4))
- Default app mode: `'idle'` → `'scale-or-chord'` (no start screen, app starts immediately with toolbox)
- Toolbox: local `ToolboxFormComponent` → `FormsWrapperComponent` from `guitar-toolbox-lib` ([`src/app/home-page/home-page.component.ts`](src/app/home-page/home-page.component.ts:14))
- `guitar-toolbox-lib` dependency: `^1.0.2` → `file:../guitar-toolbox/dist/guitar-toolbox-lib` ([`package.json`](package.json:30))
- **2026-09-02:** `guitar-toolbox-lib` inlined into `src/app/toolbox/` — removed external dependency
- `FretboardOrchestrationService` — interval logic moved inline, added Tonal.js resolution with fallback ([`src/app/services/fretboard-orchestration.service.ts`](src/app/services/fretboard-orchestration.service.ts))
- `FretboardStateService` — added `activeStrings`, `markerDisplayMode`, `hasActiveResult`, `currentSelection`, O(1) `notesMap` ([`src/app/services/fretboard-state.service.ts`](src/app/services/fretboard-state.service.ts))
- Environment config — removed `apiUrl`, removed `music-theory-api` references ([`src/environments/environment.ts`](src/environments/environment.ts))
- `HomePageComponent` — refactored to use `onToolboxEvent()` with `FretboardCommand` dispatch ([`src/app/home-page/home-page.component.ts`](src/app/home-page/home-page.component.ts:50))

### Removed
- `ModeSelectorComponent` — start screen removed
- `ScaleFormComponent`, `ScaleChordFormComponent` — replaced by library forms
- `IntervalService` (`interval.service.ts`) — logic inline in facade
- `MusicPatternApiService` (`scales-and-triads.service.ts`) — replaced by Tonal.js
- `GuitarNeck.ts` — replaced by `FretboardNotePositionService`
- Docker: `Dockerfile`, `docker-compose.yml`, `nginx.conf`, docker scripts (`docker:build`, `docker:up`, `docker:down`, `docker:logs`)
- `UICommands.ts` — replaced by `FretboardCommand` from library
- `ChordDegreeSelectorComponent` — tagged in git, removed from codebase
- `LoadingService` — no HTTP calls remain
- `toolbox.models.ts` — unused types removed

### Added
- Cloudflare Pages deployment — `wrangler.toml` with SPA routing, live at https://guitar-neck-ui.madler-andrzej.workers.dev/

---

## [0.7.0] — 2025-07-05

### Added
- `MusicSelection` domain abstraction — unified model for scale/chord/note/custom selection state ([`src/app/shared/model/music-selection.ts`](src/app/shared/model/music-selection.ts))

### Fixed
- `FretboardStateService.applyHighlightedNotes()` — replaced O(n) `Array.filter()` note lookup with O(1) `Map<string, GuitarNote>` lookup for ~150× performance improvement on hot paths ([`src/app/services/fretboard-state.service.ts`](src/app/services/fretboard-state.service.ts:25))
- `toolboxSubmit()` in `HomePageComponent` — refactored into private builder methods (`buildSingleNoteCommand()`, `buildScaleCommand()`, `buildChordCommand()`, `buildCustomPatternCommand()`) ([`src/app/home-page/home-page.component.ts`](src/app/home-page/home-page.component.ts:31))
- Pattern name Unicode in backend (`music-theory-api`) — URL `:name` parameter decoding using `decodeURIComponent()` ([`API_DOCUMENTATION.md`](API_DOCUMENTATION.md))
- `guitar-toolbox-lib` version bump to `^1.2.1` ([`package.json`](package.json))

### Performance
- Added `notesMap` in `FretboardStateService` — O(1) note lookup keyed by `"${string}-${fret}"`, rebuilt once in constructor via `buildNotesMap()`

---

## [0.6.0] — 2025-04-15 (last version)

### Added
- New production environment `environment.prod.ts` with target API at `https://music-theory-api-grv0.onrender.com`
- Feature flag `chatEnabled: false` in environment configuration
- Script `npm run build:prod` for production build
- Docker scripts: `docker:build`, `docker:up`, `docker:down`, `docker:logs`
- `Dockerfile` + `nginx.conf` for frontend deployment via nginx
- `docker-compose.yml` connecting backend (`music-theory-api`) and frontend in a single stack
- Deployment TODO in [`TODO_DEPLOY.md`](TODO_DEPLOY.md)

### Changed
- Moved API URL from `scales-and-triads.service.ts` to environment variables (`environment.apiUrl`)
- Disabled AI Chat by default (`chatEnabled: false`)
- Rotated Gemini API key — removed from frontend bundle

### Fixed
- `ToolboxSearchQuery` typing — removed redundant `CustomToolboxSearchQuery` and `isCustomToolboxSearchQuery()`
- `refreshNotesInRange()` dead code — removed from `freatboard.component.ts`
- Fret numbering starts at 0 — changed in template to `fret + 1` for compatibility with traditional fret marking
- Remove unused uuid from `GuitarNote` — removed redundant references in documentation and tests
- Template directly calling services — moved logic from templates to component methods
- Restored string labels (open-string names) above the fretboard

---

## [0.5.0] — 2025-03-20

### Added
- `MetronomeComponent` — interactive metronome with:
  - `AudioContext` engine (`MetronomeEngineService`) with sound scheduler
  - Tap-tempo (up to 6 taps, reset after 2s)
  - Time signature support: 2/4, 3/4, 4/4, 6/8
  - Tempo range 20–300 BPM
  - Visual indicator of the current beat (`currentBeat`)
- `PracticePrompts` — practice prompts for scales and chords in [`practice-prompts.data.ts`](src/app/shared/practice-prompts.data.ts)
- `PatternDisplayComponent` — panel displaying details of the current pattern along with prompts
- `PatternInfo` model and `setCurrentPattern()` method in `FretboardStateService`
- `LegendComponent` — interval color legend

---

## [0.4.0] — 2025-02-15

### Added
- `MarkerDisplayMode` — 3 marker display modes on the fretboard:
  - `interval-colors` — interval colors (default)
  - `note-names` — note names on frets
  - `neutral-dots` — neutral dots
- `LoadingService` with request counter (`requestCount`) — shows/hides loader during HTTP requests
- `HeaderComponent` with automatic help modal (on first visit, detected via `localStorage`)
- `FooterComponent`
- `StringToggleComponent` — toggle individual strings on/off
- `RangeToolbarComponent` — fret range selector with presets

---

## [0.3.0] — 2025-01-15

### Added
- Integration with `guitar-toolbox-lib` (npm) — toolbox form (`ToolboxFormComponent`, selector `lib-toolbox-form`)
- Integration with `guitar-neck-shared` (npm) — constants, chord patterns (26) and scale patterns (26)
- Support for 26 scale patterns and 26 chord patterns via backend API
- `MusicPatternApiService` (`scales-and-triads.service.ts`) — HTTP → `music-theory-api`
- `DisplayCustomPatternCommand` — custom user interval handling
- `IntervalService` (`interval.service.ts`) — marking notes with intervals (root, 2nd, 3rd, 4th, 5th, 6th, 7th, minor/major)
- Full data flow: Toolbox → Command → Facade → API → PositionService → StateService → IntervalService → UI
- `interval-note.helper.ts` — helper for generating notes from intervals

---

## [0.2.0] — 2024-11-01

### Added
- Command Pattern (`UICommands.ts`) — encapsulation of fretboard operations as separate commands:
  - `DisplaySingleNoteCommand` — display a single note
  - `DisplayAllNotesCommand` — display all notes
  - `DisplayScaleCommand` — display a scale
  - `DisplayChordCommand` — display a chord
  - `DisplayCustomPatternCommand` — display a custom pattern
- Orchestrator `FretboardOrchestrationService` (`fretboard-orchestration.service.ts`) coordinating the pipeline: theory → positions → highlighting → intervals
- `FretboardStateService` (`fretboard-state.service.ts`) — central fretboard state (visible, selected, interval)
- `FretboardNotePositionService` (`note.service.ts`) — generating note map on the fretboard (6 strings × 24 frets) and position lookup
- Angular routing: path `''` → `HomePageComponent`
- `HomePageComponent` — aggregation of toolbox and fretboard on a single page

---

## [0.1.0] — 2024-09-15

### Added
- Angular 18 project initialization with **standalone components** (no `NgModule`)
- TypeScript 5.5, RxJS 7.8 configuration
- `app.config.ts` with `provideHttpClient()`, `provideRouter()`, `provideAnimations()`
- Interactive guitar fretboard (`FreatboardComponent`):
  - Note visualization on 6 strings × 24 frets
  - Clickable notes with selection (`selected`)
  - CSS classes for root, intervals
  - Responsive layout
- `GuitarNeckComponent` — container initializing the fretboard
- `GuitarNeck.ts` — class generating the fretboard array (6 strings × 25 frets)
- `GuitarNote` model with fields: id, string, fret, note, visible, selected, interval
- Basic styles in `styles.scss` with CSS variables and dark color palette
- Test configuration: Karma 6.4 + Jasmine 5.2 + ChromeHeadless
- Documentation files: [`PRODUCT_OVERVIEW.md`](PRODUCT_OVERVIEW.md), [`ARCHITECTURE.md`](ARCHITECTURE.md), [`DEVELOPMENT.md`](DEVELOPMENT.md), [`API_DOCUMENTATION.md`](API_DOCUMENTATION.md)

---

## [0.0.0] — 2024-08-01

### Added
- Project skeleton generated by Angular CLI 18
- Basic `package.json` with Angular, RxJS, Zone.js dependencies
- TypeScript configuration (`tsconfig.json`, `tsconfig.app.json`, `tsconfig.spec.json`)
- `angular.json` file with build configuration
- `.editorconfig` file
- `.gitignore` file

---

## Postponed

The following features have been identified in the codebase but are not being actively developed:

| Feature | Status | Reason |
|---------|--------|--------|
| **AI Chat (Gemini)** — library `projects/guitar-chat` with `ChatComponent`, `AISuggestionsComponent`, `AIFacadeService`, `AIService`, `AISuggestionService` | POSTPONED | Requires Gemini API key and enabling the `chatEnabled: true` flag |
| **Note readability on fretboard** — improving note name readability | POSTPONED | Requires visual redesign of markers |
| **UI Color Palette Refresh** — refresh of interval color palette | POSTPONED | Requires redesign with WCAG AA and color-blind support |

---

# Cloudflare Pages Deployment

## Motivation

Docker-based deployment was removed along with the backend API. The app is now a pure static Angular frontend with no backend dependency. Cloudflare Pages offers free static hosting with global CDN, HTTPS, and custom domains — ideal for this project.

## Solution

Migrate from Docker/VPS to Cloudflare Pages:
1. Connect the GitHub repository to Cloudflare Pages
2. Configure build command: `npm run build`
3. Configure output directory: `dist/guitar-neck-ui`
4. Set environment variables (geminiApiKey) via Cloudflare Pages Secrets
5. Configure custom domain (optional)

## MVP

- App is deployed and accessible via Cloudflare Pages URL
- Build succeeds on Cloudflare Pages
- All static assets (images, fonts) load correctly
- Environment variables are configured for production

## Done when

- `npm run build` produces a deployable `dist/guitar-neck-ui/` directory
- Cloudflare Pages deployment is configured and working
- App is accessible via public URL
- No Docker or VPS infrastructure is required

## Status

FIXED

---

## Backlog

Full backlog is in [`BACKLOG.md`](BACKLOG.md). Open tasks:

- Localization (pl/en) for practice prompts — internationalization of practice prompts
- Metronome — visual beat indicator improvement — improvement of visual beat indicator

---

_Wersja 0.0.0 w [`package.json`](package.json) oznacza, że projekt nie doczekał się jeszcze formalnego release'a. Kolejne wersje w changelogu odzwierciedlają fazy rozwoju na podstawie analizy kodu źródłowego._
