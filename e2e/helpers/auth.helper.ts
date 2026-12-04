import { Page } from '@playwright/test';

const TEST_USER = { id: 'e2e-test-user', email: 'e2e@test.com' };

/**
 * Mock GET /api/me to return a test user, bypassing the auth guard.
 * Must be called BEFORE page.goto('/app') or any protected route.
 */
export async function mockAuthResponse(page: Page, user?: { id: string; email: string }): Promise<void> {
  const u = user ?? TEST_USER;
  await page.route('**/api/me', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ user: u }),
    });
  });
}

/**
 * Mock GET /api/credentials/status for the settings page.
 */
export async function mockCredentialsStatus(page: Page, configured: boolean): Promise<void> {
  await page.route('**/api/credentials/status', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ configured }),
    });
  });
}

/**
 * Navigate to a protected route with auth mock already set up.
 * Call mockAuthResponse() BEFORE this.
 */
export async function navigateAsUser(page: Page, url: string = '/app'): Promise<void> {
  await page.goto(url);
  await page.waitForLoadState('networkidle');
}