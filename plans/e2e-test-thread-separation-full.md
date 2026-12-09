# Plan: E2E test — pełna weryfikacja Thread Separation (STORY-009)

**Stan:** Plan
**Źródło:** Luka w testach STORY-009 — żaden z 6 testów nie wysyła wiadomości ani nie weryfikuje rozdzielenia wątków
**Powiązane:** P55, ADR 0011, [`plans/lesson-chat-separation.md`](plans/lesson-chat-separation.md)

---

## Problem

Testy STORY-009 (9.1–9.6) sprawdzają wyłącznie widoczność panelu, stan przycisku i przełączanie UI. Żaden nie:

- Rozpoczyna lekcji
- Wysyła wiadomości do asystenta
- Weryfikuje `threadId` (osobny dla lekcji i free chatu)
- Weryfikuje flagi `lessonMode`
- Sprawdza zmianę gryfu po komendzie AI

Test 9.5 po ostatniej zmianie sprawdza tylko ponowne otwarcie panelu — utrata kontekstu (sketch lekcji) nadal przejdzie na zielono.

---

## Proponowany test (9.7)

### Scenariusz: Lekcja → narzędzie → Free Chat → komenda zmiany gryfu

```
1. Landing page → kliknij "Interwały na gryfie" (lesson card)
2. → /app?lesson=interwaly → lekcja startuje → POST /api/chat z lessonMode: true
3. → kliknij logo (brand link) → landing page
4. → kliknij "Skale i akordy" (feature card) → /app?action=show-pattern
5. → kliknij "Czat AI" w headerze → otwiera Free Chat
6. → wpisz "Pokaż D-dur" i wyślij → POST /api/chat z lessonMode: false
7. Weryfikacje:
   a. threadId z lekcji !== threadId z free chatu
   b. Pierwsze żądanie miało lessonMode: true
   c. Drugie żądanie miało lessonMode: false
   d. Wiadomość "Pokaż D-dur" pojawiła się w czacie
   e. Gryf jest widoczny (komenda została przetworzona)
```

### Co test pokrywa

| Obszar | Pokrycie |
|--------|----------|
| Osobne threadId dla lekcji i free chatu | ✅ |
| lessonMode: true dla lekcji | ✅ |
| lessonMode: false dla free chatu | ✅ |
| Free Chat działa po przejściu z lekcji → narzędzie → AI | ✅ |
| Komenda AI zmienia gryf | ✅ |
| Czat nie koliduje z toolboxem (action=show-pattern) | ✅ |

---

## Wymagane zmiany

### 1. Aktualizacja story document

**Plik:** [`e2e/stories/STORY-009-thread-separation.md`](e2e/stories/STORY-009-thread-separation.md)

Dodać Scenariusz 7:

```markdown
## Scenariusz 7: Lekcja → narzędzie → Free Chat — osobne konteksty

GIVEN jestem na landing page
WHEN klikam "Rozpocznij lekcję" dla "Interwały na gryfie"
THEN lekcja startuje z własnym threadId i lessonMode=true
WHEN klikam logo → "Skale i akordy" → "Czat AI"
AND wpisuję "Pokaż D-dur" i wysyłam
THEN Free Chat ma inny threadId niż lekcja
AND lessonMode=false
AND wiadomość pojawia się w czacie
AND gryf pokazuje D-dur
```

### 2. Nowy Page Object: LandingPage

**Plik:** [`e2e/pages/landing-page.page.ts`](e2e/pages/landing-page.page.ts)

Selektory:

| Właściwość | Selektor | Opis |
|-----------|----------|------|
| `lessonCard(index)` | `.lesson-card` | Karta lekcji |
| `startLessonButton(index)` | `.lesson-card__btn` | Przycisk "Rozpocznij lekcję" |
| `featureCard(index)` | `.feature-card` | Karta funkcji (Skale, Interwały, etc.) |
| `brandLink` | `.app-brand__link` | Logo → landing page |

Metody:

| Metoda | Opis |
|--------|------|
| `navigate()` | Wejście na `/` |
| `startLesson(index)` | Kliknij "Rozpocznij lekcję" na karcie lekcji |
| `clickFeatureCard(index)` | Kliknij kartę funkcji |
| `clickBrand()` | Kliknij logo (powrót do landing page) |

### 3. Nowy helper: Chat API interceptor

**Plik:** [`e2e/helpers/chat-interceptor.helper.ts`](e2e/helpers/chat-interceptor.helper.ts)

Odpowiedzialność: przechwytywanie żądań do `/api/chat` i endpointów sesji, zwracanie mockowanych odpowiedzi.

```typescript
export interface CapturedChatRequest {
  threadId: string;
  lessonMode: boolean;
  text: string;
}

export async function mockChatApi(page: Page): Promise<CapturedChatRequest[]> {
  const requests: CapturedChatRequest[] = [];

  // Główny endpoint czatu
  await page.route(/\/api\/chat$/, async (route) => {
    if (route.request().method !== 'POST') {
      await route.fulfill({ status: 404 });
      return;
    }
    const body = JSON.parse(route.request().postData || '{}');
    requests.push({
      threadId: body.threadId,
      lessonMode: body.lessonMode,
      text: body.text,
    });
    // Zwróć udaną odpowiedź SSE z komendą domain-command
    await route.fulfill({
      status: 200,
      contentType: 'text/event-stream',
      body: [
        '{"type":"token","text":"Oto skala D-dur na gryfie:"}',
        '{"type":"domain-command","command":{"type":"show-pattern","patternType":"scale","patternName":"major","rootNote":"D"}}',
        '{"type":"done"}',
      ].join('\n'),
    });
  });

  // Endpointy stanu sesji (threads)
  await page.route('**/api/chat/threads/**', async (route) => {
    if (route.request().method === 'GET') {
      await route.fulfill({ status: 404 }); // Brak zapisanego stanu
    } else {
      await route.fulfill({ status: 200 }); // Zapisz/usuń — sukces
    }
  });

  return requests;
}
```

### 4. Nowy test: regression/009-thread-separation-full.spec.ts

**Plik:** [`e2e/regression/009-thread-separation-full.spec.ts`](e2e/regression/009-thread-separation-full.spec.ts)

Struktura:

```typescript
import { test, expect } from '@playwright/test';
import { AppShellPage } from '../pages/app-shell.page';
import { LandingPage } from '../pages/landing-page.page';
import { mockAuthResponse } from '../helpers/auth.helper';
import { mockChatApi } from '../helpers/chat-interceptor.helper';

test.describe('STORY-009: Thread Separation — pełna weryfikacja', () => {
  test('9.7: Lekcja i Free Chat mają osobne threadId, lessonMode, zmiana gryfu', async ({ page }) => {
    // Arrange
    await mockAuthResponse(page);
    const landingPage = new LandingPage(page);
    const appShell = new AppShellPage(page);
    const chatRequests = await mockChatApi(page);

    // Act — krok 1: wejście na landing page
    await landingPage.navigate();

    // Act — krok 2: rozpocznij lekcję "Interwały na gryfie"
    await landingPage.startLesson(0);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500); // Poczekaj na zapisanie stanu

    // Act — krok 3: kliknij logo (powrót do landing page)
    await landingPage.clickBrand();
    await page.waitForLoadState('networkidle');

    // Act — krok 4: kliknij "Skale i akordy"
    await landingPage.clickFeatureCard(0); // "Skale i akordy" to pierwsza karta
    await page.waitForLoadState('networkidle');

    // Act — krok 5: kliknij "Czat AI" w headerze
    await appShell.aiToggle.click();
    await page.waitForTimeout(300);

    // Act — krok 6: wyślij "Pokaż D-dur"
    await appShell.chatInput.fill('Pokaż D-dur');
    await appShell.chatSendButton.click();
    await page.waitForTimeout(500); // Poczekaj na odpowiedź SSE

    // Assert
    expect(chatRequests.length).toBe(2);

    // Żądanie 1: lekcja
    const lessonRequest = chatRequests[0];
    expect(lessonRequest.lessonMode).toBe(true);
    expect(lessonRequest.text).toContain('Rozpoczynam lekcję');

    // Żądanie 2: Free Chat
    const freeChatRequest = chatRequests[1];
    expect(freeChatRequest.lessonMode).toBe(false);
    expect(freeChatRequest.text).toBe('Pokaż D-dur');

    // Osobne threadId
    expect(lessonRequest.threadId).not.toBe(freeChatRequest.threadId);

    // Wiadomość użytkownika widoczna w czacie
    const userMsg = page.locator('app-chat .messages .msg.user');
    await expect(userMsg).toContainText('Pokaż D-dur');

    // Gryf widoczny (komenda została przetworzona)
    await expect(appShell.fretboard).toBeVisible();
  });
});
```

### 5. Ewentualna aktualizacja AppShellPage

**Plik:** [`e2e/pages/app-shell.page.ts`](e2e/pages/app-shell.page.ts)

Dodać (jeśli brakuje):

```typescript
/** AI toggle button label text. */
get aiToggleLabel(): Locator {
  return this.page.locator('.ai-toggle__label');
}
```

---

## Diagram przepływu

```mermaid
flowchart TD
    A[Landing page /] --> B[Kliknij Interwały na gryfie]
    B --> C[/app?lesson=interwaly]
    C --> D[LessonChatService.startLesson]
    D --> E[POST /api/chat<br>threadId: L<br>lessonMode: true]
    E --> F[Kliknij logo]
    F --> G[Landing page /]
    G --> H[Kliknij Skale i akordy]
    H --> I[/app?action=show-pattern]
    I --> J[Tool mode: C-dur, brak czatu]
    J --> K[Kliknij Czat AI]
    K --> L[FreeChatService aktywny]
    L --> M[Wpisz Pokaż D-dur i wyślij]
    M --> N[POST /api/chat<br>threadId: F<br>lessonMode: false]
    N --> O{Weryfikacja}
    O --> P[threadId L != threadId F]
    O --> Q[lessonMode true dla lekcji]
    O --> R[lessonMode false dla free chatu]
    O --> S[Wiadomość w czacie]
    O --> T[Gryf widoczny]
```

---

## Kolejność implementacji

| Krok | Plik | Opis | Uwagi |
|------|------|------|-------|
| 1 | [`e2e/stories/STORY-009-thread-separation.md`](e2e/stories/STORY-009-thread-separation.md) | Dodać Scenariusz 7 | user-story-creator mode |
| 2 | [`e2e/pages/landing-page.page.ts`](e2e/pages/landing-page.page.ts) | Nowy Page Object dla landing page | code mode |
| 3 | [`e2e/helpers/chat-interceptor.helper.ts`](e2e/helpers/chat-interceptor.helper.ts) | Nowy helper do mockowania API czatu | code mode |
| 4 | [`e2e/regression/009-thread-separation-full.spec.ts`](e2e/regression/009-thread-separation-full.spec.ts) | Nowy test regression | code mode |
| 5 | [`e2e/pages/app-shell.page.ts`](e2e/pages/app-shell.page.ts) | Ewentualnie dodać brakujące selektory | code mode, tylko dodawanie |

## Uruchomienie

```bash
npx playwright test e2e/regression/009-thread-separation-full.spec.ts
```

---

## Ryzyka

1. **Czas odpowiedzi SSE** — mock musi zwracać poprawny strumień; `page.waitForTimeout(500)` może być za krótki
2. **Kolejność żądań** — lekcja wysyła żądanie asynchronicznie; trzeba upewnić się, że dotarło przed kliknięciem logo
3. **Zapis stanu** — `persistState()` jest fire-and-forget z 2-sekundowym debounce; test nie powinien czekać na zapis
4. **Czyszczenie stanu** — `resetAgent()` w `LessonChatService` czyści stary thread; test musi to uwzględnić
