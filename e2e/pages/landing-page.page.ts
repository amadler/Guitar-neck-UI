import { Page, Locator } from '@playwright/test';
import { mockAuthResponse } from '../helpers/auth.helper';

/**
 * Page Object for the Landing Page (/).
 * Provides selectors and methods for feature cards, lesson cards, and brand logo.
 */
export class LandingPage {
  constructor(private page: Page) {}

  async navigate(): Promise<void> {
    await this.page.goto('/');
    await this.page.waitForLoadState('networkidle');
  }

  /** Navigate to landing page with auth mock already set up. */
  async navigateAsUser(): Promise<void> {
    await mockAuthResponse(this.page);
    await this.navigate();
  }

  /** All lesson cards in the lessons section. */
  get lessonCards(): Locator {
    return this.page.locator('.lesson-card');
  }

  /** "Rozpocznij lekcję" button inside a specific lesson card (0-based index). */
  startLessonButton(index: number): Locator {
    return this.lessonCards.nth(index).locator('.lesson-card__btn');
  }

  /** Click "Rozpocznij lekcję" on the lesson card at the given index. */
  async startLesson(index: number): Promise<void> {
    await this.startLessonButton(index).click();
    await this.page.waitForLoadState('networkidle');
  }

  /** All feature cards in the features grid. */
  get featureCards(): Locator {
    return this.page.locator('.feature-card');
  }

  /** Click a feature card by index (0-based: Skale i akordy, Interwały, Porównaj wzory, Asystent AI). */
  async clickFeatureCard(index: number): Promise<void> {
    await this.featureCards.nth(index).click();
    await this.page.waitForLoadState('networkidle');
  }

  /** Brand logo link — navigates back to landing page. */
  get brandLink(): Locator {
    return this.page.locator('.app-brand__link');
  }

  /** Click the brand logo to return to the landing page. */
  async clickBrand(): Promise<void> {
    await this.brandLink.click();
    await this.page.waitForLoadState('networkidle');
  }
}