# Guitar Neck UI — Przegląd Produktu

## Cel Produktu
Guitar Neck UI to interaktywne narzędzie edukacyjne zaprojektowane, aby pomóc gitarzystom w nauce i wizualizacji skal, akordów oraz wzorów muzycznych na gryfie gitary. Aplikacja łączy tradycyjne metody nauki z możliwościami sztucznej inteligencji.

## Główne Funkcjonalności

### 1. Interaktywny Gryf Gitary
- Wizualizacja wszystkich nut na gryfie
- Możliwość wyboru pojedynczych nut
- Interaktywne klikanie i zaznaczanie nut
- Wyświetlanie nazw nut na progach
- 3 tryby wyświetlania znaczników: kolory interwałowe, nazwy nut, neutralne kropki

### 2. Narzędzia Muzyczne (Toolbox)
- **Show** — wyświetlanie skal muzycznych lub akordów 
- **Compare** — tryb Scale + Chord z niezależnym wyborem skali i akordu
  - Akord nie musi być diatoniczny względem skali (np. C major scale + E major chord)
  - Wizualizacja relacji przez 5 ról markerów: scale-tone, chord-tone, scale-root, chord-root, chord-tone-outside-scale
  - Każda rola ma dedykowaną klasę CSS  — kolory interwałowe wyłączone w tym trybie
  - `RelationshipStripComponent` zastępuje `LegendComponent` — pokazuje legendę ról + które nuty akordu są w skali / poza skalą
  - Nuty akordu spoza skali są renderowane na gryfie (np. G# dla C major + E major)
- **Build** — custom pattern: użytkownik wpisuje interwały, aplikacja generuje nuty na gryfie
- Oznaczanie interwałów (root, 2nd, 3rd, 4th, 5th, 6th, 7th — małe/wielkie)
- Wybór tonacji (12 nut z #)
- Włączanie/wyłączanie poszczególnych strun (`StringToggleComponent`)
- Wybór zakresu progów z presetami (`RangeToolbarComponent`)

### 2.5. Metronom
- Wbudowany metronom z silnikiem AudioContext
- Obsługa metrum 2/4, 3/4, 4/4, 6/8
- Zakres tempa 20–300 BPM
- Funkcja tap-tempo (do 6 tapnięć)
- Wizualny wskaźnik bieżącego uderzenia
- Automatycznie wyświetlany gdy AI chat jest wyłączony

### 2.6. Podgląd Patternu i Ćwiczenia
- Panel wyświetlający szczegóły wybranej skali lub akordu (nuty, interwały, półtony, kroki)
- Podpowiedzi ćwiczeń (practice prompts) dopasowane do typu patternu
- Legenda kolorów interwałowych

### 3. Asystent AI 
- Czat z asystentem muzycznym
- Sugestie muzyczne oparte na zapytaniach użytkownika
- Inteligentne rekomendacje skal i akordów
- Kontekstowe wyjaśnienia teorii muzycznej
- Możliwość bezpośredniego zastosowania sugestii na gryfie

## Przepływ Pracy Użytkownika

### Wejście do aplikacji
1. Nowy użytkownik trafia na **stronę główną** (`/`) z hero sekcją, kartami funkcji i listą lekcji
2. Może kliknąć "Wypróbuj gryf" aby wejść do **widoku aplikacji** (`/app`) bez rejestracji, lub utworzyć konto / zalogować się
3. Klucz API OpenRouter konfiguruje się w **ustawieniach** (`/settings`) po zalogowaniu
4. Powracający użytkownicy mogą kliknąć logo w headerze, by wrócić do strony głównej

### Podstawowe Operacje (tryb scale-or-chord)
1. Aplikacja startuje z widocznym **pustym gryfem** — wszystkie nuty są widoczne, żadna nie jest podświetlona
2. Wybór narzędzia (Show — skala/akord, Compare — skala+akord, Build — custom pattern)
3. Wybór tonacji i patternu
4. Kliknięcie przycisku → wizualizacja patternu na gryfie
5. Interakcja z nutami, przełączanie strun, zmiana zakresu progów

### Scale-Chord Relation (tryb Compare)
1. Wybór trybu **Compare** w toolboxie
2. Niezależny wybór skali (typ + tonacja) i akordu (typ + tonacja)
3. Kliknięcie przycisku → wyświetlenie skali na gryfie z nałożonymi rolami akordu
4. `RelationshipStripComponent` pokazuje:
   - Legendę 5 ról wizualnych
   - Listę nut akordu które są wewnątrz skali
   - Listę nut akordu które są poza skalą (np. "Outside: G#")
5. Nuty akordu spoza skali są widoczne na gryfie innym stylem (`chord-tone-outside-scale`)

### Ćwiczenia z Metronomem
1. Wybór skali/akordu na gryfie
2. Włączenie metronomu i ustawienie tempa
3. Korzystanie z podpowiedzi ćwiczeń
4. Gra zgodnie z zaleceniami (np. "Graj jeden dźwięk na klik metronomu")

### Praca z AI 
1. Zadawanie pytań w czacie
2. Otrzymywanie sugestii muzycznych
3. Bezpośrednie stosowanie sugestii na gryfie
4. Eksploracja różnych wariantów muzycznych

## Integracje
- **Tonal.js** — lokalny silnik teorii muzyki (skale, akordy, interwały). 
- **guitar-neck-shared** — npm pakiet z patternami i konfiguracją gryfu

## Planowany Rozwój
- Dalsze rozszerzenie możliwości AI (lepszy streaming, feedback, struktura lekcji)
- Udoskonalenie UI/UX na mobile (P30)
- System sekwencji lekcji (P26)
- Integracja z tabulaturą

## Ograniczenia Techniczne
- AI Chat, wymaga klucza API . Jest podawany przez użytkownika i przechowywany w local storage.
- Logika teorii muzyki jest obliczana lokalnie przez Tonal.js — nie wymaga backendu
- Deployment: VPS Virterion (https://guitar-app.amadler.pl/) — szczegóły w [`docs/deployment-process.md`](docs/deployment-process.md)

## Repozytoria

Projekt składa się z dwóch repozytoriów:

| Repozytorium | Lokalna ścieżka | Opis |
|-------------|-----------------|------|
| **guitar-neck-ui** (to repo) | `c:/code/Guitar-neck-app/Guitar neck UI/` | Frontend Angular — interaktywny gryf, toolbox, czat AI, UI |
| **guitar-neck-agent** | `c:/code/Guitar-neck-app/guitar-neck-agent/` | Backend Express — API czatu, autoryzacja, persystencja sesji, PostgreSQL |

Backend jest deployowany na VPS jako kontener Docker. Frontend to statyczny Angular SPA serwowany przez Caddy.

## Wsparcie
- Dokumentacja użytkownika dostępna w aplikacji
- Intuicyjny interfejs z podpowiedziami
- Responsywny design działający na różnych urządzeniach
