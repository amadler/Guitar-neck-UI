import { test, expect } from '@playwright/test';
import { AppShellPage } from '../pages/app-shell.page';

test.describe('STORY-005: Interval Display Smoke', () => {
  test('5.1: Show intervals (major 3rd from C) — fretboard has markers', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    // Switch show-kind from "scale" to "interval" (click twice: scale→chord→interval)
    await appShell.showKindChip.click();
    await page.waitForTimeout(100);
    await appShell.showKindChip.click();
    await page.waitForTimeout(100);

    // Verify it switched to "interval"
    await expect(appShell.showKindChip).toContainText('interval');

    // The interval dropdown is the 3rd dropdown (after intent + key)
    // Default interval is "major 3" (index 4 in INTERVAL_OPTIONS)
    // Click "Pokaż"
    await appShell.submitButton.click();
    await page.waitForTimeout(500);

    const dotCount = await appShell.fretboardDots.count();
    expect(dotCount).toBeGreaterThan(0);
  });

  test('5.2: Legend is visible after showing intervals', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    // Switch to interval mode
    await appShell.showKindChip.click();
    await page.waitForTimeout(100);
    await appShell.showKindChip.click();
    await page.waitForTimeout(100);

    await appShell.submitButton.click();
    await page.waitForTimeout(500);

    await expect(appShell.legend).toBeVisible();
  });
});