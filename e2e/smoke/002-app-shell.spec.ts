import { test, expect } from '@playwright/test';
import { AppShellPage } from '../pages/app-shell.page';

test.describe('STORY-002: App Shell Smoke', () => {
  test('2.1: Fretboard renders on the page', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    await expect(appShell.fretboard).toBeVisible();
  });

  test('2.2: Toolbox contains intent dropdown with Show/Compare/Shape options', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    await expect(appShell.toolbox).toBeVisible();

    // Open the intent dropdown (first dropdown in toolbox)
    const intentDropdown = appShell.dropdown(0);
    const chip = intentDropdown.locator('.dropdown-chip');
    await chip.click();
    await page.waitForTimeout(100);

    // Check all three options exist
    const options = intentDropdown.locator('.dropdown-option');
    await expect(options).toHaveCount(3);
    await expect(options.nth(0)).toContainText('Pokaż');
    await expect(options.nth(1)).toContainText('Porównaj');
    await expect(options.nth(2)).toContainText('Kształt');
  });

  test('2.3: Toolbox defaults to Show > scale chip', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    await expect(appShell.showKindChip).toContainText('scale');
  });

  test('2.4: Range toolbar is visible', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    await expect(appShell.rangeToolbar).toBeVisible();
  });

  test('2.5: AI toggle button is visible in header', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    await expect(appShell.aiToggle).toBeVisible();
  });

  test('2.6: Pattern display is present in bottom panel and shows content after selecting a scale', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    // Pattern display exists in DOM (may be hidden when idle)
    await expect(appShell.patternDisplay).toBeAttached();

    // Show a scale to populate the pattern display
    await appShell.submitButton.click();
    await page.waitForTimeout(500);

    // Now pattern display should have content
    await expect(appShell.patternDisplay).not.toBeEmpty();
  });

  test('2.7: Footer renders', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    await expect(appShell.footer).toBeVisible();
  });

  test('2.8: Brand shows "Guitar Neck UI" and "Beta" badge', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    await expect(appShell.brandName).toContainText('Guitar Neck');
    await expect(appShell.brandBadge).toContainText('Beta');
  });
});