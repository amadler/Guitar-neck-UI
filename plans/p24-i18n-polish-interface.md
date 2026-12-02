# P24 — i18n: Polski język interfejsu

**Status:** Plan
**Data:** 2026-12-02
**Źródło:** BACKLOG.md P24, [`plans/ux-ui-audit-2026-10-05.md`](plans/ux-ui-audit-2026-10-05.md) — Problem 6

---

## Strategia

Używamy **`@angular/localize`** — oficjalnego Angular i18n.

- **HTML templates:** atrybut `i18n` z ID (np. `i18n="toolbox.label.intent"`)
- **TypeScript:** funkcja `$localize` (np. `` $localize`:toolbox-button-show:Pokaż` ``)
- **Terminy gitarowe** (bend, slide, fret, interval names: Root, ♭2, 3, 5) — pozostają angielskie
- **Brand** (Guitar Neck UI) — pozostaje angielski

---

## Faza 1: Inwentaryzacja — kompletny katalog stringów UI

### 1.1 `toolbox-builder.component.html` — Builder zdań

| # | Obecnie (EN) | Docelowo (PL) | Typ |
|---|-------------|---------------|-----|
| 1 | `I want to:` | `Chcę:` | HTML |
| 2 | `on fretboard` (×3) | `na gryfie` | HTML |
| 3 | `with chord` | `z akordem` | HTML |
| 4 | `in` | `w tonacji` | HTML |
| 5 | `scale` (jako tekst) | `skalę` | HTML |
| 6 | `Show` (przycisk submit) | `Pokaż` | HTML |
| 7 | `Cowboy` (chip) | `Otwarte` | HTML |
| 8 | `Barre` (chip) | `Barre` (zostaje — termin gitarowy) | HTML |

### 1.2 `toolbox-builder.component.ts` — Logika

| # | Obecnie (EN) | Docelowo (PL) | Typ |
|---|-------------|---------------|-----|
| 9 | `intentDisplayFn` → 'Show', 'Compare', 'Shape' | `Pokaż`, `Porównaj`, `Kształt` | TS |

### 1.3 `range-toolbar.component.html` — Zakres progów

| # | Obecnie (EN) | Docelowo (PL) | Typ |
|---|-------------|---------------|-----|
| 10 | `Range:` | `Zakres:` | HTML |
| 11 | `Custom` (etykieta przycisku) | `Własny` | HTML |
| 12 | `Show` (przycisk apply) | `Pokaż` | HTML |

### 1.4 `range-toolbar.component.ts` — Presety

| # | Obecnie (EN) | Docelowo (PL) | Typ |
|---|-------------|---------------|-----|
| 13 | `Open` (0-4) | `Otwarte` | TS |
| 14 | `5th Pos.` (5-9) | `V pozycja` | TS |
| 15 | `9th Pos.` (9-13) | `IX pozycja` | TS |
| 16 | `12th Pos.` (12-16) | `XII pozycja` | TS |
| 17 | `Full Neck` (0-24) | `Pełny gryf` | TS |
| 18 | `Custom` (trigger) | `Własny` | TS |

### 1.5 `legend.component.html` — Legenda

| # | Obecnie (EN) | Docelowo (PL) | Typ |
|---|-------------|---------------|-----|
| 19 | `Intervals Legend` | `Legenda interwałów` | HTML |
| 20 | `Markers` (label przy select) | `Markery` | HTML |
| 21 | `Interval colors` (opcja select) | `Kolory interwałów` | HTML |
| 22 | `Note names` (opcja select) | `Nazwy nut` | HTML |
| 23 | `Neutral dots` (opcja select) | `Neutralne kropki` | HTML |

### 1.6 `legend.component.ts` — Etykiety interwałów

| # | Obecnie | Decyzja |
|---|---------|---------|
| 24 | `Root`, `♭2`, `2`, `♭3`, `3`, `4`, `♭5`, `5`, `♭6`, `6`, `♭7`, `7` | **ZOSTAWIĆ** — międzynarodowy słownik muzyczny |

### 1.7 `landing-page.component.html` — Strona główna

| # | Obecnie (EN) | Docelowo (PL) | Typ |
|---|-------------|---------------|-----|
| 25 | `Guitar Neck UI` (brand) | **ZOSTAJE** | HTML |
| 26 | `Visualize scales, chords, and intervals directly on the guitar fretboard. Explore music theory in a hands-on way.` | `Wizualizuj skale, akordy i interwały bezpośrednio na gryfie gitary. Poznawaj teorię muzyki w praktyczny sposób.` | HTML |
| 27 | `Go to App` | `Przejdź do aplikacji` | HTML |
| 28 | `Create Account` | `Załóż konto` | HTML |
| 29 | `Sign In` | `Zaloguj się` | HTML |
| 30 | `What you can do` | `Co możesz zrobić` | HTML |
| 31 | `Scales & Chords` | `Skale i akordy` | HTML |
| 32 | `Visualize any scale or chord pattern across the entire neck.` | `Wyświetl dowolną skalę lub akord na całym gryfie.` | HTML |
| 33 | `Intervals` | `Interwały` | HTML |
| 34 | `Highlight specific intervals from any root note.` | `Podświetl konkretne interwały od dowolnej nuty podstawowej.` | HTML |
| 35 | `Compare Patterns` | `Porównaj wzory` | HTML |
| 36 | `Overlay a scale and chord to see how they relate.` | `Nałóż na siebie skalę i akord, by zobaczyć jak współbrzmią.` | HTML |
| 37 | `AI Assistant` | `Asystent AI` | HTML |
| 38 | `Ask questions in natural language — the AI controls the fretboard for you.` | `Zadawaj pytania po polsku — AI steruje gryfem za Ciebie.` | HTML |
| 39 | `Interactive Lessons` | `Lekcje interaktywne` | HTML |
| 40 | `Guided lessons led by the AI assistant. Learn intervals, scales, and chords step by step directly on the fretboard.` | `Lekcje prowadzone krok po kroku przez asystenta AI. Ucz się interwałów, skal i akordów bezpośrednio na gryfie.` | HTML |
| 41 | `Start Lesson` | `Rozpocznij lekcję` | HTML |
| 42 | `Guitar Neck UI — Open source tool for guitarists and music learners.` | `Guitar Neck UI — Narzędzie open source dla gitarzystów i uczących się muzyki.` | HTML |

### 1.8 `header.component.html` — Nagłówek

| # | Obecnie (EN) | Docelowo (PL) | Typ |
|---|-------------|---------------|-----|
| 43 | `AI Chat` (label przycisku) | `Czat AI` | HTML |
| 44 | `Beta` (badge) | **ZOSTAJE** | HTML |
| 45 | `Guitar Neck UI` (brand) | **ZOSTAJE** | HTML |

### 1.9 `string-toggle.component.ts` — Inline template

| # | Obecnie (EN) | Docelowo (PL) | Typ |
|---|-------------|---------------|-----|
| 46 | `title` attr: `stringName() + ' string'` | `stringName() + ' struna'` | TS template |
| 47 | `aria-label`: `'Show notes on ' + stringName() + ' string'` | `'Pokaż nuty na ' + stringName() + ' strunie'` | TS template |

### 1.10 `chat/chat.component.ts` — Inline template

| # | Obecnie | Decyzja |
|---|---------|---------|
| 48 | placeholder `Np. pokaż C-dur` | ✅ **Już PL** |
| 49 | przycisk `Wyślij` | ✅ **Już PL** |

### 1.11 `guitar-neck/guitar-neck.component.html` — Przycisk ćwiczenia

| # | Obecnie | Decyzja |
|---|---------|---------|
| 50 | `Sprawdź` | ✅ **Już PL** |

---

## Faza 2: Konfiguracja `@angular/localize`

### 2.1 Instalacja

```bash
npm install @angular/localize --save
```

(Uwaga: może być już dostępne jako transitive — sprawdzić `npm ls`)

### 2.2 `angular.json` — dodanie locale

W `projects.Guitar-neck-UI.architect.build.options` dodać:

```json
"localize": ["pl-PL"],
"i18n": {
  "sourceLocale": "pl-PL",
  "locales": {
    "pl-PL": {
      "translation": "locale/messages.pl-PL.xlf"
    }
  }
}
```

### 2.3 Struktura katalogów

```
src/
  locale/
    messages.xlf          # źródłowy (po extract)
    messages.pl-PL.xlf    # tłumaczenie
```

---

## Faza 3: Implementacja — HTML templates

### 3.1 Wzorzec: atrybut `i18n`

```html
<!-- Before -->
<span class="sentence-toolbox__label">I want to:</span>

<!-- After -->
<span class="sentence-toolbox__label" i18n="toolbox.label.intent@@intent">Chcę:</span>
```

Gdzie:
- `toolbox.label.intent` — znacznik czytelny dla dewelopera
- `@@intent` — ID translacji (opcjonalnie, używane w XLF)

### 3.2 Pliki do zmiany

| Plik | i18n ID prefix |
|------|----------------|
| `toolbox-builder.component.html` | `toolbox.*` |
| `range-toolbar.component.html` | `range.*` |
| `legend.component.html` | `legend.*` |
| `landing-page.component.html` | `landing.*` |
| `header.component.html` | `header.*` |

---

## Faza 4: Implementacja — TypeScript

### 4.1 Wzorzec: `$localize`

```typescript
// Before
intentDisplayFn = (value: ToolboxIntent) => value.charAt(0).toUpperCase() + value.slice(1);

// After — mapowanie na polskie nazwy
private readonly INTENT_LABELS: Record<ToolboxIntent, string> = {
  show: $localize`:toolbox-intent-show@@intent-show:Pokaż`,
  compare: $localize`:toolbox-intent-compare@@intent-compare:Porównaj`,
  shape: $localize`:toolbox-intent-shape@@intent-shape:Kształt`,
};
intentDisplayFn = (value: ToolboxIntent) => this.INTENT_LABELS[value];
```

### 4.2 Pliki do zmiany

| Plik | Co zmienić |
|------|-----------|
| `toolbox-builder.component.ts` | `intentDisplayFn` → polskie mapowanie |
| `range-toolbar.component.ts` | `presets` → polskie etykiety |
| `string-toggle.component.ts` | inline template → polskie aria-label/title |

---

## Faza 5: Ekstrakcja i tłumaczenie

### 5.1 Ekstrakcja

```bash
ng extract-i18n --output-path src/locale
```

### 5.2 Tłumaczenie

Edytować `src/locale/messages.xlf` → dodać `<target>` dla każdego `<source>`.

### 5.3 Build z locale

```bash
ng build --localize
```

---

## Faza 6: Weryfikacja

### Checklista "nic nie pominięte"

- [ ] `toolbox-builder.component.html` — wszystkie 8 stringów
- [ ] `toolbox-builder.component.ts` — intentDisplayFn
- [ ] `range-toolbar.component.html` — 3 stringi
- [ ] `range-toolbar.component.ts` — 6 presetów
- [ ] `legend.component.html` — 5 stringów
- [ ] `landing-page.component.html` — 17 stringów
- [ ] `header.component.html` — 1 string (AI Chat)
- [ ] `string-toggle.component.ts` — 2 stringi
- [ ] `npm test` — wszystkie testy przechodzą
- [ ] `npm run build:prod` — build produkcyjny bez błędów
- [ ] Przegląd ręczny: każdy widok `/app` po polsku
- [ ] Terminy gitarowe (bend, slide, fret, interval names) — nietknięte

---

## Kolejność implementacji

1. **Konfiguracja** — `npm install @angular/localize`, `angular.json`
2. **Toolbox** — największy efekt wizualny, najbardziej widoczny
3. **Range toolbar + Legend** — średni efekt
4. **Landing page** — dużo stringów, ale proste
5. **Header + String toggle** — drobne zmiany
6. **Ekstrakcja + tłumaczenie** — generowanie XLF
7. **Testy + weryfikacja** — `npm test`, przegląd ręczny

---

## Decyzje architektoniczne

| Decyzja | Opcja | Uzasadnienie |
|---------|-------|-------------|
| **i18n framework** | `@angular/localize` | Oficjalne Angular i18n, już dostępne, extract skonfigurowany |
| **Source locale** | `pl-PL` | Polski jako źródłowy — nie ma sensu mieć EN→PL dla jednojęzycznej appki |
| **Terminy gitarowe** | Zostają EN | Międzynarodowy słownik gitarowy (bend, slide, fret, interval names) |
| **Brand** | Zostaje EN | "Guitar Neck UI" to nazwa własna |
| **ID scheme** | `kategoria.obiekt.cecha` | Np. `toolbox.label.intent`, `landing.hero.tagline` |