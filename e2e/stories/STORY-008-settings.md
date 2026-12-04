# STORY-008: Settings Page Smoke

Jako zalogowany użytkownik,
chcę wejść na stronę ustawień i widzieć swoje dane,
żeby mieć pewność, że strona ustawień ładuje się poprawnie.

GIVEN mock `GET /api/me` zwraca usera
  AND mock `GET /api/credentials/status` zwraca `{ configured: false }`
WHEN przechodzę na `/settings`
THEN widzę email usera (`.user-info`)
  AND widzę sekcję "Klucz OpenRouter"
  AND widzę sekcję "Zmień hasło" z formularzem

## Test coverage
- `e2e/smoke/008-settings.spec.ts`

## Edge cases
- Brak dostępu bez auth (guard powinien przekierować)
- Klucz API już skonfigurowany (inny mock)