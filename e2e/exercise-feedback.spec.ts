import { test, expect } from '@playwright/test';

/**
 * E2E tests for exercise feedback on the fretboard (P22).
 *
 * Prerequisites:
 * - The app must be running on localhost:4200
 * - The app must be in a state where exercises can be started
 *
 * These tests simulate exercise flow by directly invoking domain commands
 * through the Angular app's internal mechanisms.
 *
 * Auth: The /app route is protected by authGuard which calls GET /api/me.
 * We intercept this call and return a mock user to bypass the guard.
 */

test.describe('Exercise feedback on fretboard', () => {
  test.beforeEach(async ({ page }) => {
    // Intercept the auth check to bypass the login redirect
    await page.route('**/api/me', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user: { id: 'e2e-test-user', email: 'e2e@test.com' } }),
      });
    });

    // Navigate to the app page
    await page.goto('/app');
    // Wait for the fretboard to be rendered
    await page.waitForSelector('.fretboard', { timeout: 15000 });
  });

  test('shows feedback markers after exercise submission', async ({ page }) => {
    // Start an exercise via the domain service (injected through Angular)
    // We use page.evaluate to call the domain service directly
    await page.evaluate(() => {
      const injector = (window as any).__injector;
      if (!injector) throw new Error('No injector available');
      const domainService = injector.get('DomainService');
      domainService.execute({
        type: 'start-exercise',
        question: 'Find all fifths relative to C',
        rootNote: 'C',
        expectedIntervals: ['5'],
        fretRange: { min: 0, max: 12 },
        enabledStrings: [true, true, true, true, true, true],
      });
    });

    // Wait for exercise mode to activate
    await page.waitForSelector('.exercise-bar', { timeout: 5000 });

    // Select a few notes on the fretboard
    await page.evaluate(() => {
      const injector = (window as any).__injector;
      const domainService = injector.get('DomainService');
      // Correct: G on string 4 (D string), fret 5 — fifth of C
      domainService.execute({ type: 'select-note', note: 'G', string: 4, fret: 5 });
      // Incorrect: B on string 3 (G string), fret 4 — not a fifth
      domainService.execute({ type: 'select-note', note: 'B', string: 3, fret: 4 });
    });

    // Submit the exercise
    await page.evaluate(() => {
      const injector = (window as any).__injector;
      const domainService = injector.get('DomainService');
      domainService.execute({ type: 'submit-exercise' });
    });

    // Wait for feedback to appear
    await page.waitForTimeout(500);

    // Check that the exercise feedback panel is visible
    const feedbackPanel = page.locator('.exercise-feedback-panel');
    expect(feedbackPanel).toBeVisible();

    // Check that the summary text is present
    const summary = feedbackPanel.locator('.exercise-feedback-panel__summary');
    expect(summary).toContainText('znalezionych');
    expect(summary).toContainText('pominiętych');
    expect(summary).toContainText('błędnych');

    // Check that action buttons are present
    const retryButton = feedbackPanel.locator('.exercise-feedback-panel__actions .btn--secondary');
    expect(retryButton).toContainText('Spróbuj ponownie');

    const continueButton = feedbackPanel.locator('.exercise-feedback-panel__actions .btn--primary');
    expect(continueButton).toContainText('Kontynuuj');

    // Check that feedback markers are rendered on the fretboard
    const correctMarkers = page.locator('.fretboard__dot--feedback-correct');
    expect(await correctMarkers.count()).toBeGreaterThan(0);

    const incorrectMarkers = page.locator('.fretboard__dot--feedback-incorrect');
    expect(await incorrectMarkers.count()).toBeGreaterThan(0);

    const missingMarkers = page.locator('.fretboard__dot--feedback-missing');
    expect(await missingMarkers.count()).toBeGreaterThan(0);
  });

  test('continue button clears feedback and returns to chat', async ({ page }) => {
    // Start and submit an exercise
    await page.evaluate(() => {
      const injector = (window as any).__injector;
      const domainService = injector.get('DomainService');
      domainService.execute({
        type: 'start-exercise',
        question: 'Find all fifths relative to C',
        rootNote: 'C',
        expectedIntervals: ['5'],
        fretRange: { min: 0, max: 12 },
      });
      domainService.execute({ type: 'select-note', note: 'G', string: 4, fret: 5 });
      domainService.execute({ type: 'submit-exercise' });
    });

    await page.waitForTimeout(500);

    // Verify feedback panel is visible
    expect(page.locator('.exercise-feedback-panel')).toBeVisible();

    // Click "Kontynuuj"
    await page.locator('.exercise-feedback-panel__actions .btn--primary').click();
    await page.waitForTimeout(500);

    // Verify feedback panel is gone
    expect(page.locator('.exercise-feedback-panel')).not.toBeVisible();

    // Verify fretboard is cleared (no feedback markers)
    const correctMarkers = page.locator('.fretboard__dot--feedback-correct');
    expect(await correctMarkers.count()).toBe(0);
  });

  test('retry button restarts the exercise', async ({ page }) => {
    // Start and submit an exercise
    await page.evaluate(() => {
      const injector = (window as any).__injector;
      const domainService = injector.get('DomainService');
      domainService.execute({
        type: 'start-exercise',
        question: 'Find all fifths relative to C',
        rootNote: 'C',
        expectedIntervals: ['5'],
        fretRange: { min: 0, max: 12 },
      });
      domainService.execute({ type: 'select-note', note: 'G', string: 4, fret: 5 });
      domainService.execute({ type: 'submit-exercise' });
    });

    await page.waitForTimeout(500);

    // Verify feedback panel is visible
    expect(page.locator('.exercise-feedback-panel')).toBeVisible();

    // Click "Spróbuj ponownie"
    await page.locator('.exercise-feedback-panel__actions .btn--secondary').click();
    await page.waitForTimeout(500);

    // Verify feedback panel is gone
    expect(page.locator('.exercise-feedback-panel')).not.toBeVisible();

    // Verify exercise mode is active again (exercise bar visible)
    expect(page.locator('.exercise-bar')).toBeVisible();
  });
});