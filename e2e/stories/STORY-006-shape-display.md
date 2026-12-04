# STORY-006: Shape Display Smoke

Jako zalogowany użytkownik,
chcę wyświetlić kształty chwytów (cowboy i barre) na gryfie,
żeby mieć pewność, że mechanizm wyświetlania kształtów działa.

GIVEN mock `GET /api/me` zwraca usera
  AND jestem na `/app`
WHEN wybieram intent "Shape"
  AND wybieram kategorię "Otwarte" (cowboy)
  AND wybieram kształt "C" (cowboy C)
  AND klikam "Pokaż"
THEN widzę markery na fretboardzie (`.fretboard__dot` count > 0)

GIVEN mock `GET /api/me` zwraca usera
  AND jestem na `/app`
WHEN wybieram intent "Shape"
  AND wybieram kategorię "Barre"
  AND wybieram kształt "E-form"
  AND wybieram root key "A"
  AND klikam "Pokaż"
THEN widzę markery na fretboardzie (`.fretboard__dot` count > 0)

## Test coverage
- `e2e/smoke/006-shape-display.spec.ts`

## Edge cases
- Nieznany shapeId
- Brak rootNote dla barre (powinien być wymagany)