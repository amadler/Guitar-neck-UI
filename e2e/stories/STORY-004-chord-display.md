# STORY-004: Chord Display Smoke

Jako zalogowany użytkownik,
chcę wyświetlić akord C major na gryfie za pomocą toolboxa,
żeby mieć pewność, że mechanizm wyświetlania akordów działa.

GIVEN mock `GET /api/me` zwraca usera
  AND jestem na `/app`
WHEN wybieram intent "Show"
  AND wybieram show-kind "chord"
  AND wybieram key "C"
  AND wybieram chord "M" (major)
  AND klikam "Pokaż"
THEN widzę markery na fretboardzie (`.fretboard__dot` count > 0)
  AND widzę legendę (`app-legend`)

## Test coverage
- `e2e/smoke/004-chord-display.spec.ts`

## Edge cases
- Zmiana akordu po wyświetleniu
- Akord molowy (np. Am)