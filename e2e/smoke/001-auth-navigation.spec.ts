import { test, expect } from '@playwright/test';
import { LoginPage, AppShellPage } from '../pages/app-shell.page';
import { mockAuthResponse } from '../helpers/auth.helper';

test.describe('STORY-001: Auth & Navigation Smoke', () => {
  test('1.1: Landing page renders hero, features (4 cards), and lessons section', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('.hero')).toBeVisible();
    await expect(page.locator('.hero__title')).toContainText('Guitar Neck');

    const featureCards = page.locator('.feature-card');
    await expect(featureCards).toHaveCount(4);

    await expect(page.locator('.lessons__grid')).toBeVisible();
  });

  test('1.2: Landing page shows register and login buttons when not logged in', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const registerBtn = page.locator('a.btn--primary[routerLink="/register"]');
    const loginBtn = page.locator('a.btn--ghost[routerLink="/login"]');

    await expect(registerBtn).toBeVisible();
    await expect(registerBtn).toContainText('Załóż konto');
    await expect(loginBtn).toBeVisible();
    await expect(loginBtn).toContainText('Zaloguj się');
  });

  test('1.3: Login page renders form with email, password, and submit button', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();

    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.submitButton).toContainText('Zaloguj');
  });

  test('1.4: Register page renders form with email, password, confirm, and submit', async ({ page }) => {
    await page.goto('/register');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]').first()).toBeVisible();
    await expect(page.locator('input[name="confirmPassword"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toContainText('Zarejestruj');
  });

  test('1.5: Forgot password page renders form with email and submit', async ({ page }) => {
    await page.goto('/forgot-password');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toContainText('Wyślij link');
  });

  test('1.6: Auth guard redirects to /login when no session', async ({ page }) => {
    await page.goto('/app');
    await page.waitForLoadState('networkidle');

    // Should be redirected to /login
    await expect(page).toHaveURL(/\/login/);
  });

  test('1.7: Mock auth allows access to /app with fretboard visible', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    await expect(appShell.fretboard).toBeVisible();
  });

  test('1.8: Header shows user email after login', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    await expect(appShell.userDropdownToggle).toContainText('e2e@test.com');
  });

  test('1.9: User dropdown contains Settings, Change Password, and Logout', async ({ page }) => {
    const appShell = new AppShellPage(page);
    await appShell.navigateAsUser();

    // Open the dropdown
    await appShell.userDropdownToggle.click();
    await page.waitForTimeout(100);

    const menu = appShell.userDropdownMenu;
    await expect(menu).toBeVisible();

    const items = menu.locator('.user-dropdown__item');
    await expect(items).toHaveCount(3);
    await expect(items.nth(0)).toContainText('Ustawienia');
    await expect(items.nth(1)).toContainText('Zmień hasło');
    await expect(items.nth(2)).toContainText('Wyloguj');
  });
});