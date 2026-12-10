import { Injectable, inject, signal } from '@angular/core';
import { DomainService } from '../../domain/domain.service';
import { ChatMessage } from '../models';
import { LessonRegistryService } from '../../services/lesson-registry.service';
import { ProgressService } from '../../services/progress.service';
import { SessionStateService } from '../../services/session-state.service';
import { ChatApiService } from '../../services/chat-api.service';
import { processStream, StreamState } from './stream-helper';

/**
 * Service for Lesson Mode — a structured learning session led by the AI.
 * Has its own threadId, messages, loading state, and lesson-specific fields.
 * Persists to backend with lessonId set.
 */
@Injectable({ providedIn: 'root' })
export class LessonChatService {
  private domainService = inject(DomainService);
  private lessonRegistry = inject(LessonRegistryService);
  private agentApi = inject(ChatApiService);
  private progressService = inject(ProgressService);
  private sessionState = inject(SessionStateService);

  readonly messages = signal<ChatMessage[]>([]);
  readonly loading = signal(false);

  private _threadId = crypto.randomUUID();

  /** Whether a lesson is currently active. */
  private _lessonMode = false;

  /** Id of the active lesson (set by startLesson), used for progress reporting. */
  private _lessonId: string | null = null;

  /** Id of the currently-running exercise (derived from the start-exercise command). */
  private _exerciseId: string | null = null;

  private _waitingForUser = false;

  /** Interrupt IDs from AG-UI pauses — preserved for checkpoint recovery. */
  private _interruptIds: string[] = [];

  /** Message queued while loading — sent automatically when loading completes. */
  private _pendingMessage: { value: string | null } = { value: null };

  /** Debounce timer handle for auto-save. */
  private _saveTimer: ReturnType<typeof setTimeout> | null = null;

  private get streamState(): StreamState {
    return {
      threadId: this._threadId,
      lessonMode: this._lessonMode,
      lessonId: this._lessonId ?? undefined,
      waitingForUser: this._waitingForUser,
      interruptIds: this._interruptIds,
      messages: this.messages,
      loading: this.loading,
      pendingMessage: this._pendingMessage,
    };
  }

  /**
   * Try to restore a previous session for the given lesson.
   * Looks up the existing threadId from the backend (by lessonId),
   * then loads the saved state for that thread.
   * Returns true if a saved state was found and restored.
   */
  async tryRestoreSession(lessonId: string): Promise<boolean> {
    // Find the existing thread for this lesson from the backend
    const threadId = await this.sessionState.findThreadByLesson(lessonId);
    if (!threadId) return false;

    this._threadId = threadId as `${string}-${string}-${string}-${string}-${string}`;

    const saved = await this.sessionState.loadSession(threadId);
    if (!saved) return false;

    // Restore domain state
    if (saved.domainState) {
      this.domainService.replaceState(saved.domainState);
    }

    // Restore messages
    if (saved.messages && saved.messages.length > 0) {
      this.messages.set(saved.messages);
    }

    // Restore metadata
    this._lessonMode = true;
    this._lessonId = saved.lessonId ?? lessonId;
    this._waitingForUser = saved.waitingForUser ?? false;
    this._exerciseId = saved.exerciseId ?? null;
    this._interruptIds = saved.interruptIds ?? [];

    return true;
  }

  /**
   * Start a lesson session.
   * Resets state (fresh context, no history), loads the lesson content,
   * and sends it as the first message.
   */
  async startLesson(lessonId: string): Promise<void> {
    this.resetAgent();
    this.messages.set([]);

    const lesson = this.lessonRegistry.getLesson(lessonId);
    if (!lesson) {
      this.messages.set([{ role: 'assistant', text: `❌ Nie znaleziono lekcji: "${lessonId}".` }]);
      return;
    }

    this._lessonMode = true;
    this._lessonId = lessonId;

    // Report lesson start to the backend (fire-and-forget — must not block the lesson).
    this.progressService
      .updateProgress(lessonId, { status: 'in_progress' })
      .subscribe({
        error: () => {
          // Progress persistence is best-effort — ignore backend failures.
        },
      });

    // Load lesson content from markdown file in assets
    try {
      const response = await fetch(`/assets/lessons/${lessonId}.md`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const content = await response.text();

      // Send lesson content as the first message
      await this.sendRaw(
        `Rozpoczynam lekcję: ${lesson.title}\n\n---\n${content}\n---\n\nProwadź mnie krok po kroku przez tę lekcję. Zadawaj pytania i czekaj na moje odpowiedzi.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Nieznany błąd';
      this.messages.set([{ role: 'assistant', text: `❌ Nie udało się załadować lekcji "${lesson.title}": ${msg}` }]);
    }
  }

  async send(userMessage: string): Promise<void> {
    if (!userMessage.trim()) return;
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
      (command) => {
        if (command.type === 'start-exercise') {
          // Track the exercise id for progress reporting when the user submits.
          this._exerciseId = command.question;
        }
        this.domainService.execute(command);
      },
      () => this.scheduleSave(),
      (waiting, ids) => { this._waitingForUser = waiting; if (ids) this._interruptIds = ids; },
      this.agentApi.useAgUi,
    );
  }

  /**
   * Send a message to the agent without showing the user's input in chat.
   * The assistant's response IS shown in chat.
   * Used internally by startLesson() and notifyExerciseSubmitted().
   */
  private async sendRaw(message: string): Promise<void> {
    await processStream(
      this.agentApi,
      message,
      { showUserInput: false, showAssistantOutput: true },
      this.streamState,
      this.domainService.currentState,
      (command) => {
        if (command.type === 'start-exercise') {
          this._exerciseId = command.question;
        }
        this.domainService.execute(command);
      },
      () => this.scheduleSave(),
      (waiting, ids) => { this._waitingForUser = waiting; if (ids) this._interruptIds = ids; },
      this.agentApi.useAgUi,
    );
  }

  /**
   * Notify the agent that the user has submitted an exercise.
   * The agent should call get_exercise_result to read the result and comment.
   * Also reports the exercise result to the backend (progress tracking).
   */
  async notifyExerciseSubmitted(): Promise<void> {
    this.reportExerciseResult();

    const message =
      "Użytkownik kliknął Sprawdź. Ćwiczenie zostało zweryfikowane. " +
      "Użyj narzędzia get_exercise_result aby zobaczyć wynik i skomentuj odpowiedź użytkownika.";

    await processStream(
      this.agentApi,
      message,
      { showUserInput: false, showAssistantOutput: true },
      this.streamState,
      this.domainService.currentState,
      (command) => {
        if (command.type === 'start-exercise') {
          this._exerciseId = command.question;
        }
        this.domainService.execute(command);
      },
      () => this.scheduleSave(),
      (waiting, ids) => { this._waitingForUser = waiting; if (ids) this._interruptIds = ids; },
      this.agentApi.useAgUi,
    );
  }

  /** Clear the cached agent so the next send() rebuilds it with fresh config. */
  resetAgent(): void {
    const oldThreadId = this._threadId;
    this._threadId = crypto.randomUUID();
    this._lessonMode = false;
    this._lessonId = null;
    this._exerciseId = null;
    this._waitingForUser = false;
    this._interruptIds = [];
    this._pendingMessage.value = null;

    // Clear saved state for the old thread (fire-and-forget)
    void this.sessionState.clearSession(oldThreadId).catch(() => {});
  }

  reset(): void {
    this.resetAgent();
    this.messages.set([]);
  }

  /** Cancel the currently running request. */
  abortRun(): void {
    this.agentApi.abortRun();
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
    if (!this._lessonId) return;

    try {
      await this.sessionState.saveSession(this._threadId, {
        domainState: this.domainService.currentState(),
        messages: this.messages(),
        lessonId: this._lessonId,
        waitingForUser: this._waitingForUser,
        exerciseId: this._exerciseId,
        interruptIds: this._interruptIds.length > 0 ? this._interruptIds : undefined,
      });
    } catch {
      // Session persistence is best-effort — ignore backend failures.
    }
  }

  /**
   * Persist the last exercise result to the backend (fire-and-forget).
   * Only sent when a lesson and an exercise are active (exercise results belong to a lesson).
   */
  private reportExerciseResult(): void {
    const state = this.domainService.currentState();
    if (!this._lessonId || !this._exerciseId || !state.lastExerciseResult) return;

    const result = { ...state.lastExerciseResult };
    this.progressService
      .saveExerciseResult(this._lessonId, this._exerciseId, result)
      .subscribe({
        error: () => {
          // Progress persistence is best-effort — ignore backend failures.
        },
      });
  }
}