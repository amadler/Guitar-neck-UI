import { Injectable, inject, signal } from '@angular/core';
import { ChatMessage } from '../models';
import { DomainService } from '../../domain/domain.service';
import { ChatApiService } from '../../services/chat-api.service';
import { SessionStateService } from '../../services/session-state.service';
import { processStream, StreamState } from './stream-helper';

/**
 * Service for Free Chat — a persistent conversation thread with the AI assistant.
 * No lesson context. Has its own threadId, messages, and loading state.
 * Persists to backend with lessonId=null.
 */
@Injectable({ providedIn: 'root' })
export class FreeChatService {
  private domainService = inject(DomainService);
  private agentApi = inject(ChatApiService);
  private sessionState = inject(SessionStateService);

  readonly messages = signal<ChatMessage[]>([]);
  readonly loading = signal(false);

  private _threadId = crypto.randomUUID();
  private _waitingForUser = false;
  private _pendingMessage: { value: string | null } = { value: null };
  private _saveTimer: ReturnType<typeof setTimeout> | null = null;

  /** Whether this service has been initialized (thread created/restored). */
  private _initialized = false;

  /** Promise shared across concurrent callers during initialization. */
  private _initPromise: Promise<void> | null = null;

  /**
   * Start or resume the Free Chat session.
   * Looks for an existing Free Chat thread in the backend.
   * If found, restores messages. If not, creates a new thread.
   * Safe to call concurrently — subsequent callers await the same promise.
   */
  async startOrResume(): Promise<void> {
    if (this._initialized) return;
    if (this._initPromise) return this._initPromise;

    this._initPromise = this._doStartOrResume();
    await this._initPromise;
  }

  /** Actual initialization logic, extracted for promise sharing. */
  private async _doStartOrResume(): Promise<void> {
    try {
      const threadId = await this.sessionState.findFreeChatThread();
      if (threadId) {
        this._threadId = threadId as `${string}-${string}-${string}-${string}-${string}`;
        const saved = await this.sessionState.loadSession(this._threadId);
        if (saved?.messages?.length) {
          this.messages.set(saved.messages);
          this._waitingForUser = saved.waitingForUser ?? false;
        }
      }
    } catch {
      // No saved state — start fresh
    }

    this._initialized = true;
    this._initPromise = null;
  }

  private get streamState(): StreamState {
    return {
      threadId: this._threadId,
      lessonMode: false,
      waitingForUser: this._waitingForUser,
      interruptIds: [],
      messages: this.messages,
      loading: this.loading,
      pendingMessage: this._pendingMessage,
    };
  }

  async send(userMessage: string): Promise<void> {
    if (!userMessage.trim()) return;
    // Ensure initialization completes before checking loading state
    if (!this._initialized) {
      await this.startOrResume();
    }
    if (this.loading()) {
      this._pendingMessage.value = userMessage;
      return;
    }
    await processStream(
      this.agentApi,
      userMessage,
      { showUserInput: true, showAssistantOutput: true },
      this.streamState,
      this.domainService.currentState,
      (command) => this.domainService.execute(command),
      () => this.scheduleSave(),
      undefined,
      this.agentApi.useAgUi,
    );
  }

  /** Cancel the currently running request. */
  abortRun(): void {
    this.agentApi.abortRun();
  }

  /**
   * Clear the Free Chat history with user confirmation.
   * Deletes the saved state from backend and starts a fresh thread.
   */
  clearChat(): void {
    const oldThreadId = this._threadId;
    this.messages.set([]);
    this._threadId = crypto.randomUUID();
    this._waitingForUser = false;
    this._pendingMessage.value = null;

    // Clear saved state for the old thread (fire-and-forget)
    void this.sessionState.clearSession(oldThreadId).catch(() => {});
  }

  reset(): void {
    this.clearChat();
    this._initialized = false;
    this._initPromise = null;
  }

  private scheduleSave(): void {
    if (this._saveTimer) {
      clearTimeout(this._saveTimer);
    }
    this._saveTimer = setTimeout(() => {
      this._saveTimer = null;
      void this.persistState();
    }, 2000);
  }

  private async persistState(): Promise<void> {
    try {
      await this.sessionState.saveSession(this._threadId, {
        domainState: { mode: 'scale', aiModeEnabled: true } as any, // minimal domain state for Free Chat
        messages: this.messages(),
        lessonId: undefined, // Free Chat has no lessonId
        waitingForUser: this._waitingForUser,
      });
    } catch {
      // Session persistence is best-effort
    }
  }
}