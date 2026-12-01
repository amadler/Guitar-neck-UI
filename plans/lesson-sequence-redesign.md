# Lekcja jako sekwencja — Plan implementacji

**Źródło:** [`plans/ux-ui-audit-2026-10-05.md`](ux-ui-audit-2026-10-05.md) — Problem 9
**BACKLOG:** [`BACKLOG.md`](../BACKLOG.md) — P26 (frontend), [`C:\code\Guitar-neck-app\guitar-neck-agent\BACKLOG.md`](file:///C:/code/Guitar-neck-app/guitar-neck-agent/BACKLOG.md) (backend)

## Problem

Panel lekcji miesza instrukcję, chat i sterowanie ćwiczeniem w jednym strumieniu wiadomości. Odpowiedź nauczyciela, prośba użytkownika i aktywne zadanie występują jako kolejne długie dymki. Uczący się nie zawsze wie, czy ma czytać, klikać nuty, czy już odpowiadać w czacie. Instrukcja ćwiczenia ginie w historii wiadomości.

## Cel

Lekcja staje się czytelną sekwencją kroków:

```
[CEL] → [WYJAŚNIENIE] → [INTERAKCJA NA GRYFIE] → [INFORMACJA ZWROTNA] → [NASTĘPNY KROK]
```

Każdy krok jest wizualnie wydzielony. Bieżące zadanie (interakcja) jest zawsze widoczne, historia wyjaśnień pozostaje w czacie.

## Stan obecny

- **Frontend:** `ChatService` wyświetla wszystkie wiadomości w jednym strumieniu. `ExerciseService` zarządza ćwiczeniami, ale wynik ćwiczenia i instrukcja są w czacie.
- **Backend:** `LESSON_SYSTEM_PROMPT` w `src/types/prompts.ts` instruuje AI, ale nie narzuca struktury odpowiedzi. AI może dowolnie formatować lekcję.

## Zmiany

### Część 1: Backend — struktura odpowiedzi AI

#### 1a. Nowy typ `LessonStep` w kontrakcie

```typescript
type LessonStepType = 'goal' | 'explain' | 'exercise' | 'feedback' | 'next';

interface LessonStep {
  type: LessonStepType;
  label: string;        // Krótka etykieta, np. "Cel lekcji", "Ćwiczenie 1"
  content: string;      // Treść kroku (Markdown)
  exercise?: {          // Tylko gdy type === 'exercise'
    rootNote: string;
    expectedIntervals: string[];
    question: string;
    showIntervals?: string[];
  };
}
```

#### 1b. Aktualizacja `LESSON_SYSTEM_PROMPT`

Dodać instrukcję strukturyzowania odpowiedzi jako sekwencji kroków:

```
## Struktura lekcji

Każda odpowiedź w trybie lekcji MUSI być jednym z typów kroku:
- **goal** — cel lekcji lub podsekcji (na początku)
- **explain** — krótkie wyjaśnienie (maks. 3-4 zdania)
- **exercise** — zadanie dla ucznia (użyj start_exercise)
- **feedback** — informacja zwrotna po ćwiczeniu
- **next** — następny krok / podsumowanie

Nie mieszaj typów w jednej odpowiedzi. Każda odpowiedź = jeden krok.
```

#### 1c. Nowe pole `step` w eventach odpowiedzi

Dodać opcjonalne pole `step: LessonStep` do eventów wysyłanych przez `POST /api/chat`. Frontend użyje go do wyświetlenia aktywnego kroku w osobnym panelu.

### Część 2: Frontend — UI lekcji

#### 2a. Nowy komponent `LessonPanel`

Osobny panel nad czatem (lub obok gryfu) pokazujący:

| Pole | Opis |
|------|------|
| `step.label` | Tytuł kroku (np. „Cel lekcji", „Ćwiczenie 1") |
| `step.content` | Treść (renderowany Markdown) |
| `step.type` | Ikona/kolor w zależności od typu |
| Postęp | Pasek postępu: „Krok 2 z 5" |

Panel jest zawsze widoczny, nawet gdy użytkownik przewija czat.

#### 2b. Modyfikacja `ChatService`

- Przyjąć `step` z odpowiedzi API
- Eksponować `currentStep: signal<LessonStep | null>`
- Gdy `step.type === 'exercise'`, automatycznie wywołać `startExercise`

#### 2c. Modyfikacja `AppPageComponent`

- Dodać `LessonPanel` między headerem a główną zawartością
- Gdy `currentStep()` jest null, panel jest ukryty

### Część 3: Integracja z istniejącym ExerciseService

Gdy `step.type === 'exercise'`:
1. `LessonPanel` pokazuje polecenie ćwiczenia
2. Automatycznie uruchamia `startExercise` z parametrami z `step.exercise`
3. Po submisie, `step.type` zmienia się na `'feedback'`
4. Po kliknięciu „Dalej", wysyła potwierdzenie do AI i czeka na następny krok

## Pliki do zmiany

### Backend (`guitar-neck-agent`)

| Plik | Zmiana |
|------|--------|
| `src/types/contract.ts` | Dodać `LessonStep`, `LessonStepType`, opcjonalne `step` w odpowiedzi |
| `src/types/prompts.ts` | Zaktualizować `LESSON_SYSTEM_PROMPT` o strukturę kroków |
| `src/routes/chat.ts` | Dodać `step` do eventów odpowiedzi |
| `src/tools/domain-tools.ts` | Opcjonalnie: dodać `step` do kontekstu toola |

### Frontend (`guitar-neck-ui`)

| Plik | Zmiana |
|------|--------|
| `src/app/chat/services/chat.service.ts` | Dodać `currentStep: signal<LessonStep \| null>`, przyjąć `step` z API |
| `src/app/chat/models/chat-message.ts` | Dodać `LessonStep` type |
| `src/app/lesson-panel/lesson-panel.component.ts` | **NOWY** — komponent panelu lekcji |
| `src/app/lesson-panel/lesson-panel.component.html` | **NOWY** — template panelu |
| `src/app/lesson-panel/lesson-panel.component.scss` | **NOWY** — style panelu |
| `src/app/app-page/app-page.component.html` | Dodać `<app-lesson-panel>` |
| `src/app/app-page/app-page.component.ts` | Obsługa `currentStep` |
| `src/app/app-page/app-page.component.scss` | Layout dla panelu |

## Kolejność implementacji

1. **Backend:** Dodać `LessonStep` type do kontraktu
2. **Backend:** Zaktualizować `LESSON_SYSTEM_PROMPT`
3. **Backend:** Dodać `step` do eventów odpowiedzi
4. **Frontend:** Dodać `currentStep` signal w `ChatService`
5. **Frontend:** Stworzyć `LessonPanelComponent`
6. **Frontend:** Zintegrować z `AppPageComponent`
7. **Frontend:** Integracja z `ExerciseService` — auto-start ćwiczenia z kroku
8. Testy: backend + frontend

## Zależności

- **Blokowane przez:** —
- **Blokuje:** —

## Testy

### Backend
- `POST /api/chat` z `lessonMode: true` — odpowiedź zawiera `step`
- `step.type` jest jednym z dozwolonych typów
- `step.exercise` jest obecny gdy `type === 'exercise'`

### Frontend
- `ChatService.currentStep()` aktualizuje się po otrzymaniu `step` z API
- `LessonPanel` pokazuje poprawny typ kroku
- Auto-start ćwiczenia działa gdy `step.type === 'exercise'`
- Panel jest ukryty gdy `currentStep()` jest null

## MVP

- Lekcja jest wyświetlana jako sekwencja kroków
- Bieżące zadanie jest zawsze widoczne w panelu
- Historia wyjaśnień pozostaje w czacie
- `npm run build` succeeds (oba repozytoria)
- `npm test` succeeds (oba repozytoria)

## Done when

- Backend wysyła `step` w każdym evencie odpowiedzi w trybie lekcji
- Frontend wyświetla `LessonPanel` z aktywnym krokiem
- Ćwiczenia startują automatycznie z panelu
- Po submisie panel pokazuje feedback i przycisk „Dalej"
- Wszystkie testy przechodzą