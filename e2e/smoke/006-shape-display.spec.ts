import { test, expect } from '@playwright/test';
import { AppShellPage } from '../pages/app-shell.page';

test.describe('STORY-006: Shape Display Smoke', () => {
  test('6.1: Show cowboy C chord — positions on fretboard', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    // Switch intent from "Show" to "Shape"
    const intentDropdown = appShell.dropdown(0);
    await appShell.selectDropdownOption(intentDropdown, 'Kształt');
    await page.waitForTimeout(100);

    // Category should be "Otwarte" (cowboy) by default
    // Shape dropdown should have "C major (open)" as default
    // Click "Pokaż"
    await appShell.submitButton.click();
    await page.waitForTimeout(500);

    const dotCount = await appShell.fretboardDots.count();
    expect(dotCount).toBeGreaterThan(0);
  });

  test('6.2: Show barre E-form at A — positions on fretboard', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    // Switch intent from "Show" to "Shape"
    const intentDropdown = appShell.dropdown(0);
    await appShell.selectDropdownOption(intentDropdown, 'Kształt');
    await page.waitForTimeout(100);

    // Switch category from "Otwarte" to "Barre"
    const categoryChip = appShell.page.locator('.sentence-toolbox__chip--select');
    await categoryChip.click();
    await page.waitForTimeout(100);
    await expect(categoryChip).toContainText('Barre');

    // Select "Barre E-form (major)" from the shape dropdown
    // The shape dropdown is the 2nd dropdown (after intent)
    const shapeDropdown = appShell.dropdown(1);
    await appShell.selectDropdownOption(shapeDropdown, 'Barre E-form (major)');
    await page.waitForTimeout(100);

    // Select root key "A" — the key dropdown appears after shape dropdown for barre
    // It's the 3rd dropdown
    const keyDropdown = appShell.dropdown(2);
    await appShell.selectDropdownOption(keyDropdown, 'A');
    await page.waitForTimeout(100);

    // Click "Pokaż"
    await appShell.submitButton.click();
    await page.waitForTimeout(500);

    const dotCount = await appShell.fretboardDots.count();
    expect(dotCount).toBeGreaterThan(0);
  });
});