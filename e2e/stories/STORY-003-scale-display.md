# STORY-003: Scale Display Smoke

Jako zalogowany użytkownik,
chcę wyświetlić skalę C major na gryfie za pomocą toolboxa,
żeby mieć pewność, że mechanizm wyświetlania skal działa.

GIVEN mock `GET /api/me` zwraca usera
  AND jestem na `/app`
WHEN wybieram intent "Show"
  AND wybieram show-kind "scale"
  AND wybieram key "C"
  AND wybieram scale "major"
  AND klikam "Pokaż"
THEN widzę markery na fretboardzie (`.fretboard__dot` count > 0)
  AND widzę legendę (`app-legend`)
  AND widzę informacje o skali w pattern display (`app-pattern-display`)

## Test coverage
- `e2e/smoke/003-scale-display.spec.ts`

## Edge cases
- Zmiana skali po wyświetleniu
- Pusty wynik dla nieznanej skali