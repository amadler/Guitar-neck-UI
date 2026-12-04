# Smoke Test Plan — Guitar Neck UI

> **Zasada:** Testy są prawdziwymi E2E — przechodzą przez UI (klikanie, dropdowny, formularze).
> Nie używają `page.evaluate()` ani bezpośredniego wywoływania `domainService.execute()`.
> Wyjątek: mockowanie `GET /api/me` do bypassu auth guard (to jedyny dozwolony mock).
>
> **Minimalny zestaw:** 8 story documents, 8 spec files, ~31 testów.
> Każdy test niezależny, szybki, weryfikuje obecność elementów i podstawowe interakcje.

## Cel

Zabezpieczenie aplikacji przed regresją poprzez minimalny zestaw E2E smoke testów.
Testy mają usztywnić krytyczne ścieżki — auth, główny szkielet UI, kluczowych aktorów
(scale, chord, interval, shape, compare) oraz strony ustawień.

Każdy test jest niezależny, szybki (< 30s) i weryfikuje obecność kluczowych elementów
oraz podstawowe interakcje. Testy używają mockowania auth (tak jak istniejący test
`e2e/exercise-feedback.spec.ts`) — nie wymagają działającego backendu.

---

## Struktura plików

```
e2e/
  stories/
    STORY-001-auth-navigation.md
    STORY-002-app-shell.md
    STORY-003-scale-display.md
    STORY-004-chord-display.md
    STORY-005-interval-display.md
    STORY-006-shape-display.md
    STORY-007-compare-mode.md
    STORY-008-settings.md
  smoke/
    001-auth-navigation.spec.ts
    002-app-shell.spec.ts
    003-scale-display.spec.ts
    004-chord-display.spec.ts
    005-interval-display.spec.ts
    006-shape-display.spec.ts
    007-compare-mode.spec.ts
    008-settings.spec.ts
  pages/
    login.page.ts
    app-shell.page.ts
  helpers/
    auth.helper.ts
```

---

## Story 001: Auth & Navigation Smoke

**Plik:** `e2e/stories/STORY-001-auth-navigation.md`
**Test:** `e2e/smoke/001-auth-navigation.spec.ts`

### Scenariusze

| # | Test | Asercja |
|---|------|---------|
| 1.1 | Landing page renderuje hero, features (4 karty), lessons | `.hero`, `.features__grid`, `.lessons__grid` są widoczne |
| 1.2 | Landing page pokazuje "Załóż konto" i "Zaloguj się" gdy niezalogowany | Przyciski `.btn--primary` (register) i `.btn--ghost` (login) widoczne |
| 1.3 | Login page renderuje formularz (email + hasło + submit) | Pola `input[type="email"]`, `input[type="password"]`, button "Zaloguj" |
| 1.4 | Register page renderuje formularz (email + hasło + potwierdź + submit) | Pola email, password, confirmPassword, button "Zarejestruj" |
| 1.5 | Forgot password page renderuje formularz | Pole email, button "Wyślij link" |
| 1.6 | Auth guard redirects do /login gdy brak sesji | Nawigacja do `/app` → przekierowanie na `/login` |
| 1.7 | Mock auth pozwala wejść do /app | Po mocku `/api/me` → fretboard widoczny |
| 1.8 | Header pokazuje email usera po zalogowaniu | `.user-dropdown__toggle` zawiera email |
| 1.9 | User dropdown zawiera Ustawienia, Zmień hasło, Wyloguj | 3 pozycje w `.user-dropdown__menu` |

### Mocki
- `GET /api/me` → `{ user: { id: 'e2e-test-user', email: 'e2e@test.com' } }` (dla testów 1.7-1.9)

---

## Story 002: App Shell Smoke

**Plik:** `e2e/stories/STORY-002-app-shell.md`
**Test:** `e2e/smoke/002-app-shell.spec.ts`

### Scenariusze

| # | Test | Asercja |
|---|------|---------|
| 2.1 | Fretboard renderuje się na stronie | `.fretboard` widoczny |
| 2.2 | Toolbox zawiera intent dropdown z opcjami Show/Compare/Shape | `.sentence-toolbox` widoczny, dropdown z opcjami |
| 2.3 | Toolbox domyślnie pokazuje Show > scale | Widoczny `.sentence-toolbox__chip` z "scale" |
| 2.4 | Range toolbar jest widoczny | `app-range-toolbar` widoczny |
| 2.5 | AI toggle button jest widoczny w headerze | `.ai-toggle` widoczny |
| 2.6 | Pattern display jest widoczny w bottom panelu | `app-pattern-display` widoczny |
| 2.7 | Footer renderuje się | `app-footer` widoczny |
| 2.8 | Brand z "Guitar Neck UI" i "Beta" badge widoczne | `.app-brand__name`, `.app-brand__badge` |

### Mocki
- `GET /api/me` → `{ user: { id: 'e2e-test-user', email: 'e2e@test.com' } }`

---

## Story 003: Scale Display Smoke

**Plik:** `e2e/stories/STORY-003-scale-display.md`
**Test:** `e2e/smoke/003-scale-display.spec.ts`

### Scenariusze

| # | Test | Asercja |
|---|------|---------|
| 3.1 | Show C major scale → fretboard ma markery | `.fretboard__dot` count > 0 |
| 3.2 | Legend jest widoczna po show scale | `app-legend` widoczny |
| 3.3 | Pattern display pokazuje informacje o skali | `app-pattern-display` zawiera tekst |

### Implementacja (przez UI)
1. Mock auth → nawigacja do `/app`
2. Kliknij intent dropdown → wybierz "Show"
3. Kliknij show-kind chip → ustaw na "scale" (domyślnie)
4. Kliknij key dropdown → wybierz "C"
5. Kliknij scale dropdown → wybierz "major" (z filtrem)
6. Kliknij "Pokaż" button
7. Asercja: `.fretboard__dot` count > 0, `app-legend` widoczny

### Mocki
- `GET /api/me` → mock user

---

## Story 004: Chord Display Smoke

**Plik:** `e2e/stories/STORY-004-chord-display.md`
**Test:** `e2e/smoke/004-chord-display.spec.ts`

### Scenariusze

| # | Test | Asercja |
|---|------|---------|
| 4.1 | Show C major chord → fretboard ma markery | `.fretboard__dot` count > 0 |
| 4.2 | Legend jest widoczna po show chord | `app-legend` widoczny |

### Implementacja (przez UI)
1. Mock auth → nawigacja do `/app`
2. Kliknij intent dropdown → wybierz "Show"
3. Kliknij show-kind chip → ustaw na "chord"
4. Kliknij key dropdown → wybierz "C"
5. Kliknij chord dropdown → wybierz "M" (major)
6. Kliknij "Pokaż" button
7. Asercja: `.fretboard__dot` count > 0, `app-legend` widoczny

### Mocki
- `GET /api/me` → mock user

---

## Story 005: Interval Display Smoke

**Plik:** `e2e/stories/STORY-005-interval-display.md`
**Test:** `e2e/smoke/005-interval-display.spec.ts`

### Scenariusze

| # | Test | Asercja |
|---|------|---------|
| 5.1 | Show intervals (3rd from C) → fretboard ma markery | `.fretboard__dot` count > 0 |
| 5.2 | Legend jest widoczna po show intervals | `app-legend` widoczny |

### Implementacja (przez UI)
1. Mock auth → nawigacja do `/app`
2. Kliknij intent dropdown → wybierz "Show"
3. Kliknij show-kind chip → ustaw na "interval"
4. Kliknij key dropdown → wybierz "C"
5. Kliknij interval dropdown → wybierz "3" (lub "3ć")
6. Kliknij "Pokaż" button
7. Asercja: `.fretboard__dot` count > 0, `app-legend` widoczny

### Mocki
- `GET /api/me` → mock user

---

## Story 006: Shape Display Smoke

**Plik:** `e2e/stories/STORY-006-shape-display.md`
**Test:** `e2e/smoke/006-shape-display.spec.ts`

### Scenariusze

| # | Test | Asercja |
|---|------|---------|
| 6.1 | Show cowboy C chord → pozycje na gryfie | `.fretboard__dot` count > 0 |
| 6.2 | Show barre E-form at 5 (A) → pozycje na gryfie | `.fretboard__dot` count > 0 |

### Implementacja (przez UI)
1. Mock auth → nawigacja do `/app`
2. Kliknij intent dropdown → wybierz "Shape"
3. Kliknij shape category chip → ustaw na "Otwarte" (cowboy)
4. Kliknij shape dropdown → wybierz "C" (cowboy C)
5. Kliknij "Pokaż" button
6. Asercja: `.fretboard__dot` count > 0
7. Powtórz dla barre: category → "Barre", shape → "E-form", root key → "A", "Pokaż"

### Mocki
- `GET /api/me` → mock user

---

## Story 007: Compare Mode Smoke

**Plik:** `e2e/stories/STORY-007-compare-mode.md`
**Test:** `e2e/smoke/007-compare-mode.spec.ts`

### Scenariusze

| # | Test | Asercja |
|---|------|---------|
| 7.1 | Compare C major scale with C major chord → relationship strip widoczny | `app-relationship-strip` widoczny |
| 7.2 | Fretboard ma markery po compare | `.fretboard__dot` count > 0 |

### Implementacja (przez UI)
1. Mock auth → nawigacja do `/app`
2. Kliknij intent dropdown → wybierz "Compare"
3. Kliknij scale key dropdown → wybierz "C"
4. Kliknij scale dropdown → wybierz "major"
5. Kliknij chord key dropdown → wybierz "C"
6. Kliknij chord dropdown → wybierz "M" (major)
7. Kliknij "Pokaż" button
8. Asercja: `app-relationship-strip` widoczny, `.fretboard__dot` count > 0

### Mocki
- `GET /api/me` → mock user

---

## Story 008: Settings Page Smoke

**Plik:** `e2e/stories/STORY-008-settings.md`
**Test:** `e2e/smoke/008-settings.spec.ts`

### Scenariusze

| # | Test | Asercja |
|---|------|---------|
| 8.1 | Settings page ładuje się i pokazuje email usera | `.user-info` zawiera email |
| 8.2 | Settings page pokazuje sekcję API key | Sekcja "Klucz OpenRouter" widoczna |
| 8.3 | Settings page pokazuje sekcję zmiany hasła | Sekcja "Zmień hasło" z formularzem widoczna |

### Mocki
- `GET /api/me` → `{ user: { id: 'e2e-test-user', email: 'e2e@test.com' } }`
- `GET /api/credentials/status` → `{ configured: false }` (dla statusu klucza API)

---

## Podsumowanie: 8 story documents + 8 spec files

| Story | Plik testowy | Liczba testów | Auth mock |
|-------|-------------|---------------|-----------|
| 001 Auth & Navigation | `001-auth-navigation.spec.ts` | 9 | Częściowo |
| 002 App Shell | `002-app-shell.spec.ts` | 8 | Tak |
| 003 Scale Display | `003-scale-display.spec.ts` | 3 | Tak |
| 004 Chord Display | `004-chord-display.spec.ts` | 2 | Tak |
| 005 Interval Display | `005-interval-display.spec.ts` | 2 | Tak |
| 006 Shape Display | `006-shape-display.spec.ts` | 2 | Tak |
| 007 Compare Mode | `007-compare-mode.spec.ts` | 2 | Tak |
| 008 Settings | `008-settings.spec.ts` | 3 | Tak |

**Razem: ~31 testów, 8 plików, 8 story documents**

---

## Wymagane Page Objects

1. **`e2e/pages/login.page.ts`** — metody: `navigate()`, `loginAsTestUser()` (przez mock), `fillEmail()`, `fillPassword()`, `submit()`
2. **`e2e/pages/app-shell.page.ts`** — metody: `navigate()`, `mockAuth()`, `getFretboard()`, `getToolbox()`, `getHeader()`

## Wymagane Helpers

1. **`e2e/helpers/auth.helper.ts`** — `mockAuthResponse(page, user?)`, `setupAuthGuardBypass(page)`

---

## Kolejność implementacji

1. Helper auth (wspólny dla wszystkich testów)
2. Page Objects (LoginPage, AppShellPage)
3. Story 001 (Auth & Navigation) — najważniejszy, blokuje resztę
4. Story 002 (App Shell) — szkielet aplikacji
5. Story 003-007 (Scale, Chord, Interval, Shape, Compare) — kluczowi aktorzy
6. Story 008 (Settings) — strona ustawień

---

## Groomed: 2026-12-04