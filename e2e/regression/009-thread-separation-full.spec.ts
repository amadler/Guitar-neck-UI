import { test, expect } from '@playwright/test';
import { AppShellPage } from '../pages/app-shell.page';
import { LandingPage } from '../pages/landing-page.page';
import { mockAuthResponse } from '../helpers/auth.helper';
import { mockChatApi } from '../helpers/chat-interceptor.helper';

test.describe('STORY-009: Thread Separation — pełna weryfikacja kontekstów', () => {
  test('9.7: Lekcja i Free Chat mają osobne threadId, lessonMode, zmiana gryfu', async ({ page }) => {
    // ── Arrange ──────────────────────────────────────────────────────
    await mockAuthResponse(page);
    const landingPage = new LandingPage(page);
    const appShell = new AppShellPage(page);
    const chatRequests = await mockChatApi(page);

    // ── Act — krok 1: wejście na landing page ────────────────────────
    await landingPage.navigate();

    // ── Act — krok 2: rozpocznij lekcję "Interwały na gryfie" ────────
    // Kliknięcie "Rozpocznij lekcję" → nawigacja do /app?lesson=interwaly
    // → AppPageComponent.ngOnInit() → LessonChatService.startLesson()
    // → POST /api/chat z lessonMode: true
    // waitForLoadState('networkidle') czeka aż wszystkie żądania (w tym /api/chat) zakończone
    await landingPage.startLesson(0);

    // ── Act — krok 3: wyślij wiadomość w lekcji ──────────────────────
    // → LessonChatService.send() → POST /api/chat z lessonMode: true, ten sam threadId
    // Dowodzi, że lekcja nie została odłączona przez setActiveService(null)
    await expect(appShell.chat).toBeVisible();
    await appShell.chatInput.fill('Pokaż C-dur');
    await appShell.chatSendButton.click();

    // ── Act — krok 4: kliknij logo (powrót do landing page) ──────────
    await landingPage.clickBrand();

    // ── Act — krok 5: kliknij "Skale i akordy" (feature card index 0) ─
    // → /app?action=show-pattern → tool mode, C-dur na gryfie
    await landingPage.clickFeatureCard(0);

    // ── Act — krok 6: kliknij "Czat AI" w headerze ───────────────────
    // → aiModeEnabled = true → ChatService auto-selects FreeChatService
    await appShell.aiToggle.click();
    await expect(appShell.chat).toBeVisible();

    // ── Act — krok 7: wyślij "Pokaż D-dur" ───────────────────────────
    // → FreeChatService.send() → POST /api/chat z lessonMode: false
    await appShell.chatInput.fill('Pokaż D-dur');
    await appShell.chatSendButton.click();

    // ── Assert ───────────────────────────────────────────────────────
    // expect().toContainText() ma wbudowany timeout 5s — czeka na odpowiedź SSE

    // Mamy dokładnie 3 żądania: lekcja start, lekcja odpowiedź, free chat
    // expect.poll() czeka aż tablica osiągnie oczekiwany rozmiar (flakiness guard)
    await expect.poll(() => chatRequests.length).toBe(3);

    // Żądanie 1: lekcja start (auto-generated przez startLesson)
    const lessonStart = chatRequests[0];
    expect(lessonStart.lessonMode).toBe(true);
    expect(lessonStart.text).toContain('Rozpoczynam lekcję');

    // Żądanie 2: lekcja — odpowiedź użytkownika
    const lessonReply = chatRequests[1];
    expect(lessonReply.lessonMode).toBe(true);
    expect(lessonReply.text).toBe('Pokaż C-dur');
    // Ten sam threadId co start lekcji — dowód, że lekcja nie została odłączona
    expect(lessonReply.threadId).toBe(lessonStart.threadId);

    // Żądanie 3: Free Chat
    const freeChatRequest = chatRequests[2];
    expect(freeChatRequest.lessonMode).toBe(false);
    expect(freeChatRequest.text).toBe('Pokaż D-dur');

    // Osobne threadId — kluczowa asercja
    expect(lessonStart.threadId).not.toBe(freeChatRequest.threadId);
    expect(lessonStart.threadId).toBeTruthy();
    expect(freeChatRequest.threadId).toBeTruthy();

    // Wiadomość użytkownika widoczna w czacie Free Chat
    const userMsg = page.locator('app-chat .messages .msg.user');
    await expect(userMsg).toContainText('Pokaż D-dur');

    // Odpowiedź asystenta widoczna w czacie Free Chat (expect czeka do 5s)
    const assistantMsg = page.locator('app-chat .messages .msg.assistant');
    await expect(assistantMsg).toContainText('Oto skala D-dur na gryfie');

    // Pattern display shows D-dur (komenda show-pattern z root=D została przetworzona)
    await expect(page.locator('.pattern-card__title')).toContainText('D');
  });
});