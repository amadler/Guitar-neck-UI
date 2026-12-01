# Mobile redesign — Plan implementacji

**Źródło:** [`plans/ux-ui-audit-2026-10-05.md`](ux-ui-audit-2026-10-05.md) — Problem 1
**BACKLOG:** [`BACKLOG.md`](../BACKLOG.md) — P30

## Problem

Na 390 px szerokości (mobile):
1. **Pasek wyboru skali/akordu** nie mieści się w widoku — użytkownik musi przewijać poziomo
2. **Gryf** pokazuje tylko część progów — fragment jest poza ekranem
3. **Legenda** ucieka poza ekran (szczególnie w trybie relacji)
4. **Dwie kolumny szczegółów** w trybie porównania wypadają poza ekran
5. **Zagnieżdżony scroll** (poziomy wewnątrz pionowego) jest trudny do odkrycia i przypadkowo przesuwa cały dokument

## Cel

Na wąskich ekranach (<600 px):
- Wszystkie kontrolki i informacje mieszczą się w viewporcie bez poziomego scrolla
- Gryf pokazuje jawny zakres widocznych progów z prostym sterowaniem przesuwaniem
- Legenda jest dostępna przy gryfie (zawijana lub jako rozwijany panel)
- Szczegóły porównania układają się w pionie
- Markery pozostają czytelne (nie zmniejszamy gryfu)

## Zasady projektowe

1. **Nie zmniejszać gryfu** — markery muszą pozostać czytelne i klikalne
2. **Nie ukrywać funkcji** — wszystkie tryby (scale, chord, compare) dostępne na mobile
3. **Priority: zawartość nad kontrolkami** — gryf zajmuje maksymalną dostępną szerokość
4. **Jawny scroll** — przesuwanie gryfu jest widoczne i intuicyjne (przyciski strzałek, nie gest przeciągania)

## Zmiany

### 1. Kompaktowy pasek sterowania (toolbox)

Obecnie toolbox ma długie poziome selektory. Na mobile:

| Element | Rozwiązanie |
|---------|-------------|
| Wybór typu (Show/Compare) | Dwa przyciski obok siebie: „Pokaż" / „Porównaj" |
| Wybór wzoru (scale/chord) | Select w jednej linii z rootem |
| Wybór roota | Select (krótki) |
| Przycisk akcji | „Pokaż" — jeden przycisk |

Wszystko w jednym, zawijanym wierszu. Żaden element nie wymaga poziomego scrolla.

### 2. Jawny zakres progów + sterowanie

Obecnie `range-toolbar` pokazuje suwak zakresu. Na mobile:

- **Zakres widoczny:** etykieta „Progi 0–12" (zamiast suwaka)
- **Przesuwanie:** przyciski `◀` / `▶` przesuwają zakres o 5 progów
- **Szybki wybór:** przyciski „0–12", „12–24" (jeśli zakres na to pozwala)

### 3. Legenda — panel rozwijany

Obecnie legenda jest stałym paskiem pod gryfem. Na mobile:

- Domyślnie zwinięta: przycisk „Legenda" z liczbą aktywnych interwałów
- Po kliknięciu: rozwija się pod gryfem (nie poza ekranem)
- Zawiera wszystkie elementy obecnej legendy, ale w układzie pionowym (zawijane)

### 4. Porównanie — układ pionowy

W trybie `scale-chord` (relationship), szczegóły są obecnie w dwóch kolumnach obok siebie. Na mobile:

- Skala i akord w osobnych sekcjach, jedna pod drugą
- Każda sekcja: nazwa + lista interwałów
- Wspólne podsumowanie różnic na dole

### 5. Gryf — responsywna szerokość

- `fretboard` zajmuje 100% szerokości viewportu (minus padding)
- Liczba widocznych progów zależy od szerokości: im węższy ekran, tym mniej progów, ale większy zoom
- Domyślnie: 5-7 progów na mobile (zamiast 12+ na desktopie)
- Strzałki przesuwają widok o 3-4 progi

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/app/toolbox/toolbox-builder.component.html` | Alternatywny, kompaktowy układ dla `<600px` |
| `src/app/toolbox/toolbox-builder.component.scss` | Media query dla mobile, flex-wrap, mniejsze fonty |
| `src/app/range-toolbar/range-toolbar.component.html` | Uproszczony widok mobile: etykieta + strzałki |
| `src/app/range-toolbar/range-toolbar.component.scss` | Style dla mobile |
| `src/app/legend/legend.component.html` | Rozwijany panel na mobile (z `[class.collapsed]`) |
| `src/app/legend/legend.component.scss` | Style dla zwiniętej/rozwiniętej legendy |
| `src/app/legend/legend.component.ts` | Obsługa toggle collapse |
| `src/app/relationship-strip/relationship-strip.component.html` | Układ pionowy na mobile |
| `src/app/relationship-strip/relationship-strip.component.scss` | Media query: kolumny → wiersze |
| `src/app/guitar-neck/guitar-neck.component.html` | Responsywna szerokość, `fretOffset` sterowany strzałkami |
| `src/app/guitar-neck/guitar-neck.component.scss` | `max-width: 100%`, media queries |
| `src/app/guitar-neck/guitar-neck.component.ts` | Obsługa przesuwania zakresu (strzałki) |
| `src/app/services/fretboard-state.service.ts` | Opcjonalnie: `fretOffset` jako część snapshotu |
| `src/app/app-page/app-page.component.html` | Layout: panele pod/obok gryfu w zależności od szerokości |
| `src/app/app-page/app-page.component.scss` | Media queries dla całego layoutu |

## Kolejność implementacji

1. **Toolbox** — kompaktowy układ na mobile (najbardziej widoczna zmiana)
2. **Range toolbar** — etykieta + strzałki zamiast suwaka
3. **Gryf** — responsywna szerokość, sterowanie przesuwaniem
4. **Legenda** — rozwijany panel
5. **Relationship strip** — pionowy układ
6. **App page** — spójny layout mobile
7. Testy wizualne na 390×844, 1366×768, 1440×900

## Zasady CSS

- Użyć `@media (max-width: 600px)` dla wszystkich zmian mobile
- Nie duplikować selektorów — użyć `mobile` klasy lub `@container` queries
- Zachować istniejący layout desktopowy bez zmian

## Testy

- Wizualne: screenshoty na 390×844 dla każdego trybu (scale, chord, relationship, exercise)
- Funkcjonalne: przesuwanie zakresu działa, legenda się rozwija/zawija
- `npm test` — wszystkie istniejące testy nadal przechodzą

## Co NIE wchodzi w zakres

- **Nie** zmieniamy logiki domenowej — tylko widok
- **Nie** dodajemy gestów (swipe) — tylko przyciski
- **Nie** zmniejszamy rozmiaru markerów
- **Nie** zmieniamy desktopowego layoutu

## MVP

- Na 390×844 wszystkie kontrolki mieszczą się w viewporcie
- Gryf pokazuje 5-7 progów z możliwością przesunięcia
- Legenda jest dostępna (rozwijana)
- Porównanie skala-akord jest czytelne (pionowo)
- `npm run build` succeeds
- `npm test` succeeds

## Done when

- Brak poziomego overflow w podstawowym przepływie na 390×844
- Sterowanie przesuwaniem gryfu działa (strzałki)
- Legenda jest rozwijana/zawijana
- Relationship strip układa się pionowo
- Wszystkie testy przechodzą
- Screenshoty na 390×844 potwierdzają brak uciętych elementów