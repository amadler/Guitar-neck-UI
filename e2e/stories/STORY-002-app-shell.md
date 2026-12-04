# STORY-002: App Shell Smoke

Jako zalogowany użytkownik,
chcę widzieć kompletny szkielet aplikacji z wszystkimi kluczowymi komponentami,
żeby mieć pewność, że żaden element UI nie został usunięty lub przesunięty.

GIVEN mock `GET /api/me` zwraca usera
WHEN przechodzę na `/app`
THEN widzę fretboard (`.fretboard`)
  AND widzę toolbox (`.sentence-toolbox`) z dropdownem intent
  AND widzę chip "scale" w toolboxie (domyślny show-kind)
  AND widzę range toolbar (`app-range-toolbar`)
  AND widzę AI toggle button (`.ai-toggle`)
  AND widzę pattern display (`app-pattern-display`)
  AND widzę footer (`app-footer`)
  AND widzę brand "Guitar Neck UI" (`.app-brand__name`)
  AND widzę badge "Beta" (`.app-brand__badge`)

## Test coverage
- `e2e/smoke/002-app-shell.spec.ts`

## Edge cases
- Brak dostępu bez auth (testowane w STORY-001)