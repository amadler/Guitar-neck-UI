import { Injectable, inject, Signal, signal } from '@angular/core';
import { ChatMessage } from '../models';
import { FreeChatService } from './free-chat.service';
import { LessonChatService } from './lesson-chat.service';
import { DomainService } from '../../domain/domain.service';

/**
 * Facade service that delegates to the appropriate conversation service
 * based on the current application mode.
 *
 * - When a lesson is active (via ?lesson=), delegates to LessonChatService
 * - When Free Chat is active (via action=ai-mode or header toggle), delegates to FreeChatService
 * - When in Tool Mode, no service is active (chat hidden)
 */
@Injectable({ providedIn: 'root' })
export class ChatService {
  private domainService = inject(DomainService);
  private freeChatService = inject(FreeChatService);
  private lessonChatService = inject(LessonChatService);

  /** The currently active conversation service. Set by AppPageComponent. */
  get activeService(): FreeChatService | LessonChatService | null {
    return this._activeOverride;
  }

  private _activeOverride: FreeChatService | LessonChatService | null = null;

  /** Set which service is currently active. Called by AppPageComponent. */
  setActiveService(service: FreeChatService | LessonChatService | null): void {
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

  reset(): void {
    this.freeChatService.reset();
    this.lessonChatService.reset();
  }
}