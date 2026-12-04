# STORY-005: Interval Display Smoke

Jako zalogowany użytkownik,
chcę wyświetlić interwały (3. od C) na gryfie za pomocą toolboxa,
żeby mieć pewność, że mechanizm wyświetlania interwałów działa.

GIVEN mock `GET /api/me` zwraca usera
  AND jestem na `/app`
WHEN wybieram intent "Show"
  AND wybieram show-kind "interval"
  AND wybieram key "C"
  AND wybieram interval "3" (lub "3ć")
  AND klikam "Pokaż"
THEN widzę markery na fretboardzie (`.fretboard__dot` count > 0)
  AND widzę legendę (`app-legend`)

## Test coverage
- `e2e/smoke/005-interval-display.spec.ts`

## Edge cases
- Wyświetlenie wielu interwałów naraz
- Interwał spoza zakresu