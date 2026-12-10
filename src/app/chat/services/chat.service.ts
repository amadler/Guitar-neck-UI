import { Injectable, inject, Signal, signal, effect } from '@angular/core';
import { ChatMessage } from '../models';
import { FreeChatService } from './free-chat.service';
import { LessonChatService } from './lesson-chat.service';
import { DomainService } from '../../domain/domain.service';

/**
 * Facade service that delegates to the appropriate conversation service.
 *
 * Auto-selects FreeChatService when aiModeEnabled becomes true and no
 * explicit override has been set. AppPageComponent can override via
 * setActiveService() for lesson mode or action=ai-mode.
 */
@Injectable({ providedIn: 'root' })
export class ChatService {
  private domainService = inject(DomainService);
  private freeChatService = inject(FreeChatService);
  private lessonChatService = inject(LessonChatService);

  private _activeOverride: FreeChatService | LessonChatService | null = null;
  private _autoSelect = false;

  constructor() {
    // Auto-select FreeChatService when aiModeEnabled becomes true
    // and no explicit override was set via setActiveService()
    effect(() => {
      const enabled = this.domainService.currentState().aiModeEnabled;
      if (enabled && !this._autoSelect && !this._activeOverride) {
        this._autoSelect = true;
        this._activeOverride = this.freeChatService;
        // Restore saved Free Chat state (fire-and-forget — idempotent)
        void this.freeChatService.startOrResume();
      } else if (!enabled && this._autoSelect) {
        this._autoSelect = false;
        this._activeOverride = null;
      }
    });
  }

  /** The currently active conversation service. */
  get activeService(): FreeChatService | LessonChatService | null {
    return this._activeOverride;
  }

  /**
   * Set which service is currently active. Called by AppPageComponent.
   * Passing null clears the override — the auto-select effect will re-evaluate.
   */
  setActiveService(service: FreeChatService | LessonChatService | null): void {
    this._autoSelect = false;
    this._activeOverride = service;
  }

  get messages(): Signal<ChatMessage[]> {
    return this.activeService?.messages ?? signal<ChatMessage[]>([]).asReadonly();
  }

  get loading(): Signal<boolean> {
    return this.activeService?.loading ?? signal(false).asReadonly();
  }

  async send(userMessage: string): Promise<void> {
    if (!this.activeService) return;
    await this.activeService.send(userMessage);
  }

  /** Cancel the currently running request. Safe to call when idle. */
  abortRun(): void {
    if (!this.activeService) return;
    this.activeService.abortRun();
  }

  reset(): void {
    this.freeChatService.reset();
    this.lessonChatService.reset();
  }
}