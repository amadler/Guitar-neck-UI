import { Page, Locator } from '@playwright/test';
import { mockAuthResponse } from '../helpers/auth.helper';

/** Escape special regex characters in a string. */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class LoginPage {
  constructor(private page: Page) {}

  async navigate(): Promise<void> {
    await this.page.goto('/login');
    await this.page.waitForLoadState('networkidle');
  }

  get emailInput(): Locator {
    return this.page.locator('input[type="email"]');
  }

  get passwordInput(): Locator {
    return this.page.locator('input[type="password"]');
  }

  get submitButton(): Locator {
    return this.page.locator('button[type="submit"]');
  }

  async fillEmail(email: string): Promise<void> {
    await this.emailInput.fill(email);
  }

  async fillPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }
}

export class AppShellPage {
  constructor(private page: Page) {}

  async navigateAsUser(): Promise<void> {
    await mockAuthResponse(this.page);
    await this.page.goto('/app');
    await this.page.waitForLoadState('networkidle');
  }

  get fretboard(): Locator {
    return this.page.locator('.fretboard');
  }

  get toolbox(): Locator {
    return this.page.locator('.sentence-toolbox');
  }

  get showKindChip(): Locator {
    return this.page.locator('.sentence-toolbox__chip--select');
  }

  get rangeToolbar(): Locator {
    return this.page.locator('app-range-toolbar');
  }

  get aiToggle(): Locator {
    return this.page.locator('.ai-toggle');
  }

  get patternDisplay(): Locator {
    return this.page.locator('app-pattern-display');
  }

  get footer(): Locator {
    return this.page.locator('app-footer');
  }

  get brandName(): Locator {
    return this.page.locator('.app-brand__name');
  }

  get brandBadge(): Locator {
    return this.page.locator('.app-brand__badge');
  }

  get userDropdownToggle(): Locator {
    return this.page.locator('.user-dropdown__toggle');
  }

  get userDropdownMenu(): Locator {
    return this.page.locator('.user-dropdown__menu');
  }

  get fretboardDots(): Locator {
    return this.page.locator('.fretboard__dot');
  }

  get legend(): Locator {
    return this.page.locator('app-legend');
  }

  get relationshipStrip(): Locator {
    return this.page.locator('app-relationship-strip');
  }

  get submitButton(): Locator {
    return this.page.locator('.sentence-toolbox__submit');
  }

  /**
   * Open a dropdown by clicking its chip, then select an option by text.
   * The dropdown is identified by being inside the toolbox.
   */
  async selectDropdownOption(dropdownLocator: Locator, optionText: string): Promise<void> {
    // Click the chip to open the panel
    const chip = dropdownLocator.locator('.dropdown-chip');
    await chip.click();
    await this.page.waitForTimeout(100);

    // Check if there's a filter input — if so, type to filter
    const filterInput = dropdownLocator.locator('.dropdown-filter');
    if (await filterInput.isVisible()) {
      await filterInput.fill(optionText);
      await this.page.waitForTimeout(100);
    }

    // Click the option — use exact text matching to avoid partial matches (e.g. "A" vs "A#")
    const option = dropdownLocator.locator('.dropdown-option').filter({ hasText: new RegExp(`^\\s*${escapeRegex(optionText)}\\s*$`) });
    await option.first().click();
    await this.page.waitForTimeout(100);
  }

  /**
   * Get all dropdown wrappers inside the toolbox.
   */
  get dropdowns(): Locator {
    return this.page.locator('.sentence-toolbox app-dropdown');
  }

  /**
   * Get a specific dropdown by index (0-based).
   */
  dropdown(index: number): Locator {
    return this.dropdowns.nth(index);
  }

  // ── Chat / AI selectors ──

  /** The chat component container. */
  get chat(): Locator {
    return this.page.locator('app-chat .chat');
  }

  /** Chat header title text. */
  get chatTitle(): Locator {
    return this.page.locator('.chat__title');
  }

  /** Chat input field. */
  get chatInput(): Locator {
    return this.page.locator('app-chat input[name="q"]');
  }

  /** Chat send button. */
  get chatSendButton(): Locator {
    return this.page.locator('app-chat button[type="submit"]');
  }

  /** Chat clear button (trash icon). */
  get chatClearButton(): Locator {
    return this.page.locator('.chat__clear-btn');
  }

  /** Chat messages container. */
  get chatMessages(): Locator {
    return this.page.locator('app-chat .messages');
  }

  /** The bottom panel chat wrapper. */
  get bottomPanelChat(): Locator {
    return this.page.locator('.bottom-panel__chat');
  }
}