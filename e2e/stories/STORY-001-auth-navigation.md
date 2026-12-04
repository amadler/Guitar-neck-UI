# STORY-001: Auth & Navigation Smoke

Jako niezalogowany użytkownik,
chcę widzieć landing page, móc przejść do logowania/rejestracji,
a po zalogowaniu dostać się do aplikacji,
żeby mieć pewność, że podstawowy flow auth działa.

GIVEN przeglądarka na stronie głównej `/`
THEN widzę hero z tytułem "Guitar Neck UI"
  AND widzę 4 feature cards (Skale i akordy, Interwały, Porównaj wzory, Asystent AI)
  AND widzę sekcję lekcji
  AND widzę przycisk "Załóż konto"
  AND widzę przycisk "Zaloguj się"

GIVEN przeglądarka na `/login`
THEN widzę formularz z polem email
  AND widzę formularz z polem hasła
  AND widzę przycisk "Zaloguj"

GIVEN przeglądarka na `/register`
THEN widzę formularz z polem email
  AND widzę formularz z polem hasła
  AND widzę formularz z polem potwierdzenia hasła
  AND widzę przycisk "Zarejestruj"

GIVEN przeglądarka na `/forgot-password`
THEN widzę formularz z polem email
  AND widzę przycisk "Wyślij link"

GIVEN przeglądarka na `/app` (bez sesji)
THEN zostaję przekierowany na `/login`

GIVEN mock `GET /api/me` zwraca usera
WHEN przechodzę na `/app`
THEN widzę fretboard
  AND header pokazuje email usera
  AND dropdown usera zawiera "Ustawienia", "Zmień hasło", "Wyloguj"

## Test coverage
- `e2e/smoke/001-auth-navigation.spec.ts`

## Edge cases
- Brak sesji → redirect na /login
- Mock sesji → dostęp do /app
- Landing page w zależności od stanu auth (zalogowany/niezalogowany)