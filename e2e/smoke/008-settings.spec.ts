import { test, expect } from '@playwright/test';
import { mockAuthResponse, mockCredentialsStatus } from '../helpers/auth.helper';

test.describe('STORY-008: Settings Page Smoke', () => {
  test('8.1: Settings page loads and shows user email', async ({ page }) => {
    await mockAuthResponse(page);
    await mockCredentialsStatus(page, false);
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.user-info')).toContainText('e2e@test.com');
  });

  test('8.2: Settings page shows API key section', async ({ page }) => {
    await mockAuthResponse(page);
    await mockCredentialsStatus(page, false);
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('h3').first()).toContainText('Konto');
    // The second h3 should be about OpenRouter key
    const headings = page.locator('h3');
    await expect(headings.nth(1)).toContainText('Klucz OpenRouter');
  });

  test('8.3: Settings page shows change password section with form', async ({ page }) => {
    await mockAuthResponse(page);
    await mockCredentialsStatus(page, false);
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // The third h3 should be "Zmień hasło"
    const headings = page.locator('h3');
    await expect(headings.nth(2)).toContainText('Zmień hasło');

    // Check form fields exist
    await expect(page.locator('input[name="currentPassword"]')).toBeVisible();
    await expect(page.locator('input[name="newPassword"]')).toBeVisible();
    await expect(page.locator('input[name="confirmPassword"]')).toBeVisible();
  });
});