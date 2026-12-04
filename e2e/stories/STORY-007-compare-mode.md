# STORY-007: Compare Mode Smoke

Jako zalogowany użytkownik,
chcę porównać skalę C major z akordem C major,
żeby mieć pewność, że mechanizm porównania wzorów działa.

GIVEN mock `GET /api/me` zwraca usera
  AND jestem na `/app`
WHEN wybieram intent "Compare"
  AND wybieram scale key "C"
  AND wybieram scale "major"
  AND wybieram chord key "C"
  AND wybieram chord "M" (major)
  AND klikam "Pokaż"
THEN widzę relationship strip (`app-relationship-strip`)
  AND widzę markery na fretboardzie (`.fretboard__dot` count > 0)

## Test coverage
- `e2e/smoke/007-compare-mode.spec.ts`

## Edge cases
- Porównanie skali z samą sobą
- Porównanie w różnych tonacjach