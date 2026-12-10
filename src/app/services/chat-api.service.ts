import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { DomainCommand } from '../domain/commands';
import { DomainState } from '../domain/state';
import { HttpAgent, HttpAgentConfig } from '@ag-ui/client';

// ─── Shared event type (used by both NDJSON and AG-UI transports) ───────

export type AgentEvent =
  | { type: 'token'; text: string }
  | { type: 'domain-command'; command: DomainCommand; commandId?: string }
  | { type: 'interrupt'; waitingForUser: boolean; interruptIds?: string[] }
  | { type: 'interrupt-resolved' }
  | { type: 'error'; message: string }
  | { type: 'done' };

// ─── Chat body (NDJSON shape) ───────────────────────────────────────────

export interface ChatBody {
  type: 'message' | 'resume';
  threadId: string;
  text: string;
  domainState: DomainState;
  lessonMode: boolean;
  lessonId?: string;
  /** Interrupt IDs to resume from — required when type === 'resume' for AG-UI. */
  resume?: string[];
}

// ─── Service ────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class ChatApiService {
  private baseUrl = environment.apiUrl;
  private agent: HttpAgent | null = null;

  /** Whether AG-UI transport is enabled by the feature flag. */
  get useAgUi(): boolean {
    return environment.features.useAgUi;
  }

  // ── Public API ──────────────────────────────────────────────────────

  /**
   * NDJSON transport — used by both Free Chat (legacy) and Lesson mode.
   * POST to /api/chat, parse NDJSON lines.
   */
  async send(
    body: ChatBody,
    onEvent: (event: AgentEvent) => void,
  ): Promise<void> {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    });

    if (!response.ok || !response.body) {
      throw new Error(`HTTP ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.trim()) continue;
          onEvent(JSON.parse(line) as AgentEvent);
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  /**
   * AG-UI transport — used by Free Chat when useAgUi flag is on.
   * Uses HttpAgent from @ag-ui/client for proper protocol handling,
   * SSE parsing, and event lifecycle management.
   */
  async sendAgUi(
    body: ChatBody,
    onEvent: (event: AgentEvent) => void,
  ): Promise<void> {
    // ── Resolve interrupt for resume ─────────────────────────────────
    const intent = body.type === 'resume' ? 'resume' : 'message';

    // ── Create HttpAgent ─────────────────────────────────────────────
    const config: HttpAgentConfig = {
      url: `${this.baseUrl}/api/chat/ag-ui`,
      fetch: (url: string, init: RequestInit) =>
        fetch(url, { ...init, credentials: 'include' }),
    };

    // Keep a local reference so callbacks can read the abort signal
    // even after this.agent has been cleared by abortRun().
    const agent = new HttpAgent(config);
    this.agent = agent;
    agent.threadId = body.threadId;

    // Add user message to agent
    agent.addMessage({
      id: crypto.randomUUID(),
      role: 'user',
      content: body.text,
    } as any);

    // ── Dedup state ──────────────────────────────────────────────────
    const seenCommandIds = new Set<string>();

    /**
     * Tracks whether a terminal event (done / error) has been emitted.
     * Used to prevent double-emission when both the subscriber callback
     * AND the runAgent() promise fire for the same failure, and to
     * detect broken connections that end without any terminal event.
     */
    let didEmitTerminalEvent = false;

    /**
     * Emit a terminal event exactly once. All paths (subscriber,
     * catch, post-run check) funnel through this guard.
     */
    const emitTerminal = (event: AgentEvent): void => {
      if (didEmitTerminalEvent) return;
      didEmitTerminalEvent = true;
      onEvent(event);
    };

    try {
      const resumeEntries = body.resume?.map(id => ({
        interruptId: id,
        status: 'resolved' as const,
      }));

      await agent.runAgent(
        {
          forwardedProps: {
            guitarNeck: {
              mode: body.lessonMode ? 'lesson' : 'free',
              lessonId: body.lessonId,
              intent,
              domainState: body.domainState,
            },
          },
          resume: resumeEntries,
        },
        {
          onTextMessageContentEvent: ({ event }) => {
            onEvent({ type: 'token', text: event.delta });
          },

          onCustomEvent: ({ event }) => {
            if (event.name !== 'guitar-neck.domain-command.v1') return;

            const value = event.value as Record<string, unknown> | undefined;
            if (!value) return;

            const commandId = value['commandId'] as string | undefined;
            const command = value['command'] as DomainCommand | undefined;
            if (!command) return;

            // Deduplicate commands by commandId within this run
            if (commandId) {
              if (seenCommandIds.has(commandId)) return;
              seenCommandIds.add(commandId);
            }

            onEvent({ type: 'domain-command', command, commandId });
          },

          onRunFinishedEvent: (params) => {
            if (params.outcome === 'interrupt') {
              onEvent({
                type: 'interrupt',
                waitingForUser: true,
                interruptIds: params.interrupts.map(i => i.id),
              });
            } else if (params.outcome === 'success') {
              onEvent({ type: 'interrupt-resolved' });
            }
            emitTerminal({ type: 'done' });
          },

          onRunErrorEvent: ({ event }) => {
            // SDK may fire RUN_ERROR with "Aborted" after abortRun().
            // Use the local agent reference (not this.agent, which
            // abortRun() may have cleared) to check the signal.
            if (agent.abortController.signal.aborted) {
              emitTerminal({ type: 'done' });
              return;
            }
            emitTerminal({
              type: 'error',
              message: (event as any).message ?? 'Błąd wykonania',
            });
          },

          onRunFailed: ({ error }) => {
            // Intentional abort → finalize without error
            if (error.name === 'AbortError') {
              emitTerminal({ type: 'done' });
              return;
            }
            emitTerminal({
              type: 'error',
              message: 'Połączenie zostało przerwane.',
            });
          },
        },
      );

      // After runAgent resolves, if no terminal event was emitted
      // (e.g. broken connection that didn't trigger onRunFailed),
      // emit an error so the user knows the response is incomplete.
      if (!didEmitTerminalEvent) {
        emitTerminal({
          type: 'error',
          message: 'Połączenie zostało przerwane.',
        });
      }
    } catch (err: unknown) {
      // Subscriber callbacks (onRunFailed) fire BEFORE the promise
      // rejects, so didEmitTerminalEvent is already true in the
      // common case. This catch handles the rare case where neither
      // subscriber fired (e.g. unexpected error in runAgent itself).
      if (didEmitTerminalEvent) return;

      if (err instanceof Error && err.name === 'AbortError') {
        emitTerminal({ type: 'done' });
      } else {
        emitTerminal({
          type: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Nieznany błąd połączenia',
        });
      }
    } finally {
      this.agent = null;
    }
  }

  /** Cancel the current AG-UI run. Safe to call when no run is active. */
  abortRun(): void {
    if (this.agent) {
      this.agent.abortRun();
      this.agent = null;
    }
  }
}