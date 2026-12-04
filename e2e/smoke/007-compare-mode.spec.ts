import { test, expect } from '@playwright/test';
import { AppShellPage } from '../pages/app-shell.page';

test.describe('STORY-007: Compare Mode Smoke', () => {
  test('7.1: Compare C major scale with C major chord — relationship strip visible', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    // Switch intent from "Show" to "Compare"
    const intentDropdown = appShell.dropdown(0);
    await appShell.selectDropdownOption(intentDropdown, 'Porównaj');
    await page.waitForTimeout(100);

    // In Compare mode, there are 4 dropdowns:
    // 1. scale key (default: C)
    // 2. scale type (default: major)
    // 3. chord key (default: C)
    // 4. chord type (default: major)
    // All defaults are correct for C major scale + C major chord
    // Click "Pokaż"
    await appShell.submitButton.click();
    await page.waitForTimeout(500);

    await expect(appShell.relationshipStrip).toBeVisible();
  });

  test('7.2: Fretboard has markers after compare', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    const intentDropdown = appShell.dropdown(0);
    await appShell.selectDropdownOption(intentDropdown, 'Porównaj');
    await page.waitForTimeout(100);

    await appShell.submitButton.click();
    await page.waitForTimeout(500);

    const dotCount = await appShell.fretboardDots.count();
    expect(dotCount).toBeGreaterThan(0);
  });
});