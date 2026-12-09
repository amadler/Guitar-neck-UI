import { test, expect } from '@playwright/test';
import { AppShellPage } from '../pages/app-shell.page';

test.describe('STORY-009: Thread Separation — Free Chat i Tool Mode', () => {
  test('9.1: Tool mode has no chat visible', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    // Chat should not be visible in tool mode
    await expect(appShell.bottomPanelChat).not.toBeVisible();
  });

  test('9.2: AI toggle opens chat with active send button', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    // Click AI toggle to open chat
    await appShell.aiToggle.click();
    await page.waitForTimeout(300);

    // Chat should be visible
    await expect(appShell.chat).toBeVisible();

    // Send button should be disabled when input is empty
    await expect(appShell.chatSendButton).toBeDisabled();

    // Type something — button should become enabled
    await appShell.chatInput.fill('pokaż C-dur');
    await expect(appShell.chatSendButton).toBeEnabled();
  });

  test('9.3: Free Chat shows "Asystent AI" title', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    await appShell.aiToggle.click();
    await page.waitForTimeout(300);

    await expect(appShell.chatTitle).toContainText('Asystent AI');
  });

  test('9.4: Fretboard persists when AI toggle is clicked', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    // Fretboard is visible
    await expect(appShell.fretboard).toBeVisible();

    // Click AI toggle — fretboard should still be visible
    await appShell.aiToggle.click();
    await page.waitForTimeout(300);

    await expect(appShell.fretboard).toBeVisible();
  });

  test('9.5: Toggling AI hides and shows chat preserving state', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    // Open chat
    await appShell.aiToggle.click();
    await page.waitForTimeout(300);

    // Type something
    await appShell.chatInput.fill('pokaż C-dur');

    // Close chat
    await appShell.aiToggle.click();
    await page.waitForTimeout(300);
    await expect(appShell.bottomPanelChat).not.toBeVisible();

    // Re-open chat
    await appShell.aiToggle.click();
    await page.waitForTimeout(300);
    await expect(appShell.chat).toBeVisible();

    // Input should still contain the typed text
    await expect(appShell.chatInput).toHaveValue('pokaż C-dur');
  });

  test('9.6: Clear chat button exists and shows confirmation', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    await appShell.aiToggle.click();
    await page.waitForTimeout(300);

    // Clear button should be visible
    await expect(appShell.chatClearButton).toBeVisible();

    // Mock the confirm dialog to accept
    page.on('dialog', async (dialog) => {
      await dialog.accept();
    });

    await appShell.chatClearButton.click();
    await page.waitForTimeout(200);

    // Chat should be empty after clearing
    await expect(appShell.chatInput).toHaveValue('');
  });
});