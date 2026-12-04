import { test, expect } from '@playwright/test';
import { AppShellPage } from '../pages/app-shell.page';

test.describe('STORY-003: Scale Display Smoke', () => {
  test('3.1: Show C major scale — fretboard has markers', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    // Intent is already "Show" (default), show-kind is "scale" (default)
    // Select key "C" (first dropdown after intent) — C is default, skip
    // Select scale "major" (second dropdown after intent) — major is default, skip
    // Click "Pokaż"
    await appShell.submitButton.click();
    await page.waitForTimeout(500);

    const dotCount = await appShell.fretboardDots.count();
    expect(dotCount).toBeGreaterThan(0);
  });

  test('3.2: Legend is visible after showing a scale', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    await appShell.submitButton.click();
    await page.waitForTimeout(500);

    await expect(appShell.legend).toBeVisible();
  });

  test('3.3: Pattern display shows scale info after showing a scale', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    await appShell.submitButton.click();
    await page.waitForTimeout(500);

    // Pattern display should contain some text about the scale
    await expect(appShell.patternDisplay).not.toBeEmpty();
  });
});