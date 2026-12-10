import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { DomainCommand } from '../domain/commands';
import { DomainState } from '../domain/state';
import { EventType } from '@ag-ui/core';

// ─── Shared event type (used by both NDJSON and AG-UI transports) ───────

export type AgentEvent =
  | { type: 'token'; text: string }
  | { type: 'domain-command'; command: DomainCommand; commandId?: string }
  | { type: 'interrupt'; waitingForUser: boolean }
  | { type: 'error'; message: string }
  | { type: 'done' };

// ─── Chat body (NDJSON shape, also used to derive AG-UI body) ───────────

export interface ChatBody {
  type: 'message' | 'resume';
  threadId: string;
  text: string;
  domainState: DomainState;
  lessonMode: boolean;
  lessonId?: string;
}

// ─── AG-UI body shape (mapped from ChatBody) ────────────────────────────

interface AgUiMessage {
  id: string;
  role: 'user';
  content: string;
}

interface AgUiResumeEntry {
  interruptId: string;
  status: 'resolved';
  payload?: string;
}

interface AgUiRunInput {
  threadId: string;
  messages?: AgUiMessage[];
  forwardedProps: {
    guitarNeck: {
      mode: 'free' | 'lesson';
      lessonId?: string;
      intent: 'message' | 'lesson-start' | 'exercise-submitted' | 'resume';
      domainState: DomainState;
    };
  };
  resume?: AgUiResumeEntry[];
}

// ─── Raw AG-UI SSE event (what comes off the wire) ──────────────────────

interface AgUiRawEvent {
  type: string;
  [key: string]: unknown;
}

// ─── Service ────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class ChatApiService {
  private baseUrl = environment.apiUrl;
  private abortController: AbortController | null = null;

  /** Whether to use AG-UI transport. Controlled by feature flag. */
  get useAgUi(): boolean {
    return environment.features.useAgUi;
  }

  // ── Public API ──────────────────────────────────────────────────────

  async send(
    body: ChatBody,
    onEvent: (event: AgentEvent) => void,
  ): Promise<void> {
    if (this.useAgUi) {
      return this.sendAgUi(body, onEvent);
    }
    return this.sendNdjson(body, onEvent);
  }

  /** Cancel the current run. Safe to call when no run is active. */
  abortRun(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }

  // ── NDJSON transport (existing) ─────────────────────────────────────

  private async sendNdjson(
    body: ChatBody,
    onEvent: (event: AgentEvent) => void,
  ): Promise<void> {
    this.abortController = new AbortController();

    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
      signal: this.abortController.signal,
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
    } catch (err: unknown) {
      // Silent abort — caller initiated cancellation
      if (err instanceof DOMException && err.name === 'AbortError') return;
      throw err;
    } finally {
      reader.releaseLock();
    }
  }

  // ── AG-UI transport ─────────────────────────────────────────────────

  private async sendAgUi(
    body: ChatBody,
    onEvent: (event: AgentEvent) => void,
  ): Promise<void> {
    this.abortController = new AbortController();
    const signal = this.abortController.signal;

    const input = this.buildAgUiInput(body);

    const response = await fetch(`${this.baseUrl}/api/chat/ag-ui`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(input),
      signal,
    });

    if (!response.ok || !response.body) {
      throw new Error(`HTTP ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let runId: string | null = null;
    let currentMessageId: string | null = null;
    const seenCommandIds = new Set<string>();

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n');
        buffer = events.pop() ?? '';

        for (const line of events) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          const jsonStr = trimmed.slice(6).trim();
          if (!jsonStr) continue;

          const raw: AgUiRawEvent = JSON.parse(jsonStr);

          // Track runId and messageId for context
          if (raw['type'] === EventType.RUN_STARTED) {
            runId = (raw['runId'] as string | undefined) ?? null;
          }
          if (raw['type'] === EventType.TEXT_MESSAGE_START) {
            currentMessageId = (raw['messageId'] as string | undefined) ?? null;
          }

          // Convert AG-UI event → AgentEvent(s)
          const agentEvents = this.convertAgUiEvent(
            raw, runId, currentMessageId, seenCommandIds,
          );
          if (!agentEvents || agentEvents.length === 0) continue;

          for (const evt of agentEvents) {
            onEvent(evt);
          }
        }
      }
    } catch (err: unknown) {
      // If we aborted, don't emit an error — the caller knows
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      throw err;
    } finally {
      reader.releaseLock();
    }
  }

  // ── AG-UI body builder ──────────────────────────────────────────────

  private buildAgUiInput(body: ChatBody): AgUiRunInput {
    const intent = body.type === 'resume' ? 'resume' : 'message';

    const input: AgUiRunInput = {
      threadId: body.threadId,
      messages: [
        {
          id: crypto.randomUUID(),
          role: 'user',
          content: body.text,
        },
      ],
      forwardedProps: {
        guitarNeck: {
          mode: body.lessonMode ? 'lesson' : 'free',
          lessonId: body.lessonId,
          intent,
          domainState: body.domainState,
        },
      },
    };

    // For resume, add resume entries
    if (body.type === 'resume') {
      input.resume = [
        {
          interruptId: body.threadId, // Backend matches by thread context
          status: 'resolved',
          payload: body.text,
        },
      ];
    }

    return input;
  }

  // ── AG-UI → AgentEvent converter ───────────────────────────────────
  //
  // Returns an array of AgentEvent(s) since a single AG-UI event may
  // expand to multiple semantic events (e.g. RUN_FINISHED → interrupt + done).

  private convertAgUiEvent(
    raw: AgUiRawEvent,
    _runId: string | null,
    _currentMessageId: string | null,
    seenCommandIds: Set<string>,
  ): AgentEvent[] | null {
    switch (raw['type']) {
      case EventType.TEXT_MESSAGE_CONTENT: {
        const delta = (raw['delta'] as string | undefined) ?? '';
        return [{ type: 'token', text: delta }];
      }

      case EventType.CUSTOM: {
        const name = raw['name'] as string | undefined;
        if (name !== 'guitar-neck.domain-command.v1') return null;

        const value = raw['value'] as Record<string, unknown> | undefined;
        if (!value) return null;

        const commandId = value['commandId'] as string | undefined;
        const command = value['command'] as DomainCommand | undefined;
        if (!command) return null;

        // Deduplicate commands by commandId within this run
        if (commandId) {
          if (seenCommandIds.has(commandId)) return null;
          seenCommandIds.add(commandId);
        }

        return [{ type: 'domain-command', command, commandId }];
      }

      case EventType.RUN_FINISHED: {
        const outcome = raw['outcome'] as Record<string, unknown> | undefined;
        if (outcome?.['type'] === 'interrupt') {
          // Emit interrupt first, then done — stream-helper handles both
          return [
            { type: 'interrupt' as const, waitingForUser: true },
            { type: 'done' as const },
          ];
        }
        return [{ type: 'done' as const }];
      }

      case EventType.RUN_ERROR: {
        const message = (raw['message'] as string | undefined) ?? 'Unknown error';
        return [{ type: 'error' as const, message }];
      }

      // Events we intentionally ignore:
      case EventType.RUN_STARTED:
      case EventType.TEXT_MESSAGE_START:
      case EventType.TEXT_MESSAGE_END:
      case EventType.STEP_STARTED:
      case EventType.STEP_FINISHED:
      case EventType.STATE_SNAPSHOT:
      case EventType.STATE_DELTA:
      case EventType.MESSAGES_SNAPSHOT:
        return null;

      default:
        return null;
    }
  }
}