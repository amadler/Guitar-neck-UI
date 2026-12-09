# STORY-009: Thread Separation — Free Chat i Lesson mają osobne konteksty

Jako użytkownik chcę żeby rozmowa z asystentem AI (Free Chat) i lekcja prowadzona (Lesson) miały osobne konteksty, żeby przełączanie między nimi nie mieszało odpowiedzi.

## Scenariusz 1: Send button działa po wejściu na /app

GIVEN jestem na landing page
WHEN klikam "Przejdź do aplikacji"
THEN widzę gryf i toolbox
AND przycisk "Wyślij" nie istnieje (bo czat jest ukryty)

## Scenariusz 2: Free Chat — czysty kontekst po action=ai-mode

GIVEN jestem zalogowany
WHEN wchodzę na `/app?action=ai-mode`
THEN widzę czat z tytułem "Asystent AI"
AND przycisk "Wyślij" jest aktywny
AND pole tekstowe jest puste
AND nie ma wiadomości z lekcji

## Scenariusz 3: Free Chat — wysyłanie wiadomości

GIVEN jestem na `/app?action=ai-mode`
WHEN wpisuję "pokaż C-dur" i klikam "Wyślij"
THEN wiadomość pojawia się w czacie
AND przycisk "Wyślij" jest nieaktywny podczas wysyłania (gdy pole puste)

## Scenariusz 4: Free Chat — czyszczenie czatu

GIVEN mam historię rozmowy w Free Chacie
WHEN klikam przycisk 🗑️
THEN pojawia się alert potwierdzenia
WHEN potwierdzam
THEN czat jest pusty

## Scenariusz 5: Narzędzia bez czatu

GIVEN jestem na landing page
WHEN klikam "Skale i akordy"
THEN widzę gryf z C-dur
AND nie ma panelu czatu

## Scenariusz 6: Przełączanie między narzędziem a czatem

GIVEN jestem na gryfie z C-dur (narzędzie)
WHEN klikam "Czat AI" w headerze
THEN panel czatu się otwiera
AND gryf dalej pokazuje C-dur
WHEN wpisuję "co to za skala?"
THEN wiadomość się wysyła (przycisk nie jest zablokowany)

## Edge cases

- `/app` bez parametrów — przycisk "Wyślij" nie istnieje (bo czat domyślnie ukryty)
- `/app?action=ai-mode` bez zalogowania — przekierowanie do logowania
- `/app?action=show-pattern` — czat ukryty, ale kliknięcie "Czat AI" w headerze powinno otworzyć Free Chat

## Test coverage

- `e2e/smoke/009-thread-separation.spec.ts`