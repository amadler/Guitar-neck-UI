import { test, expect } from '@playwright/test';
import { AppShellPage } from '../pages/app-shell.page';

test.describe('STORY-004: Chord Display Smoke', () => {
  test('4.1: Show C major chord — fretboard has markers', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    // Switch show-kind from "scale" to "chord" by clicking the chip
    await appShell.showKindChip.click();
    await page.waitForTimeout(100);

    // Verify it switched to "chord"
    await expect(appShell.showKindChip).toContainText('chord');

    // Click "Pokaż" — defaults: key=C, chord=major
    await appShell.submitButton.click();
    await page.waitForTimeout(500);

    const dotCount = await appShell.fretboardDots.count();
    expect(dotCount).toBeGreaterThan(0);
  });

  test('4.2: Legend is visible after showing a chord', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    await appShell.showKindChip.click();
    await page.waitForTimeout(100);

    await appShell.submitButton.click();
    await page.waitForTimeout(500);

    await expect(appShell.legend).toBeVisible();
  });
});