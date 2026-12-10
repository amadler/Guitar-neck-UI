import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ChatApiService, ChatBody, AgentEvent } from './chat-api.service';
import { DomainState } from '../domain/state';



// ─── Fixtures ───────────────────────────────────────────────────────────

const DEFAULT_STATE: DomainState = {
  mode: 'scale',
  aiModeEnabled: false,
  displayMode: null,
  rootNote: 'C',
  patternName: 'major',
  fretRange: { min: 0, max: 24 },
  enabledStrings: [true, true, true, true, true, true],
  markerDisplayMode: 'interval-colors',
  exerciseMode: false,
};

const DEFAULT_BODY: ChatBody = {
  type: 'message',
  threadId: 'test-thread',
  text: 'pokaż C-dur',
  domainState: DEFAULT_STATE,
  lessonMode: false,
};

const encoder = new TextEncoder();

function sseEvent(data: Record<string, unknown>): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify(data)}\n\n`);
}

function mockFetch(body: ReadableStream<Uint8Array>, status = 200): void {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
    new Response(body, {
      status,
      headers: { 'Content-Type': 'text/event-stream' },
    }),
  ));
}

function mockFetchNetworkError(): void {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
}

function createService(): ChatApiService {
  return new ChatApiService();
}

// ─── Tests ──────────────────────────────────────────────────────────────

describe('ChatApiService.sendAgUi — finalizacja tury', () => {
  let service: ChatApiService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = createService();
  });

  afterEach(() => {
    vi.unstubAllGlobals()
  });

  // 1. Broken stream — SSE closes without RUN_FINISHED/RUN_ERROR
  it('urwany strumień → jeden error, tekst zachowany', async () => {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(sseEvent({ type: 'RUN_STARTED', threadId: 't1', runId: 'r1' }));
        controller.enqueue(sseEvent({ type: 'TEXT_MESSAGE_START', messageId: 'm1', role: 'assistant' }));
        controller.enqueue(sseEvent({ type: 'TEXT_MESSAGE_CONTENT', messageId: 'm1', delta: 'Zobacz' }));
        controller.enqueue(sseEvent({ type: 'TEXT_MESSAGE_END', messageId: 'm1' }));
        controller.close(); // no RUN_FINISHED
      },
    });
    mockFetch(stream);

    const events: AgentEvent[] = [];
    await service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const errors = events.filter((e): e is AgentEvent & { type: 'error' } => e.type === 'error');
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain('przerwane');

    expect(events.some((e) => e.type === 'token' && e.text === 'Zobacz')).toBe(true);
    expect(events.filter((e) => e.type === 'done')).toHaveLength(0);
  });

  // 2. Intentional abort — abortRun() during open stream
  it('celowy abort → done, brak błędu, tekst zachowany', async () => {
    // Stream that never closes
    const stream = vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(sseEvent({ type: 'RUN_STARTED', threadId: 't1', runId: 'r1' }));
          controller.enqueue(sseEvent({ type: 'TEXT_MESSAGE_START', messageId: 'm1', role: 'assistant' }));
          controller.enqueue(sseEvent({ type: 'TEXT_MESSAGE_CONTENT', messageId: 'm1', delta: 'Zobacz' }));

          init.signal?.addEventListener('abort', () => {
            controller.error(new DOMException('Aborted', 'AbortError'));
          }, { once: true });
        },
      });

      return new Response(stream, { headers: { 'Content-Type': 'text/event-stream' } });
    }));

    const events: AgentEvent[] = [];
    const sendPromise = service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    // Small delay to let HttpAgent start processing, then abort
    await vi.waitFor(() =>
      expect(events).toContainEqual({ type: 'token', text: 'Zobacz' }),
    );
    service.abortRun();

    await sendPromise;

    expect(events.filter((e) => e.type === 'error')).toHaveLength(0);
    expect(events.filter((e) => e.type === 'done')).toHaveLength(1);
    expect(events.some((e) => e.type === 'token' && e.text === 'Zobacz')).toBe(true);
  });

  // 3. RUN_ERROR from backend
  it('RUN_ERROR → jeden error, tekst zachowany', async () => {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(sseEvent({ type: 'RUN_STARTED', threadId: 't1', runId: 'r1' }));
        controller.enqueue(sseEvent({ type: 'TEXT_MESSAGE_START', messageId: 'm1', role: 'assistant' }));
        controller.enqueue(sseEvent({ type: 'TEXT_MESSAGE_CONTENT', messageId: 'm1', delta: 'Zobacz' }));
        controller.enqueue(sseEvent({ type: 'TEXT_MESSAGE_END', messageId: 'm1' }));
        controller.enqueue(sseEvent({ type: 'RUN_ERROR', message: 'Server failure', code: 'STREAM_ERROR' }));
        controller.close();
      },
    });
    mockFetch(stream);

    const events: AgentEvent[] = [];
    await service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const errors = events.filter((e) => e.type === 'error');
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain('failure');

    expect(events.some((e) => e.type === 'token' && e.text === 'Zobacz')).toBe(true);
    expect(events.filter((e) => e.type === 'done')).toHaveLength(0);
  });

  // 4. Fetch rejects immediately (network error)
  it('fetch odrzuca → dokładnie jeden error', async () => {
    mockFetchNetworkError();

    const events: AgentEvent[] = [];
    await service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const errors = events.filter((e) => e.type === 'error');
    expect(errors).toHaveLength(1);

    expect(events.filter((e) => e.type === 'done')).toHaveLength(0);
  });

  // ── Interrupt lifecycle ─────────────────────────────────────────────────

  it('RUN_FINISHED interrupt → emit interruptIds + done', async () => {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(sseEvent({ type: 'RUN_STARTED', threadId: 't1', runId: 'r1' }));
        controller.enqueue(sseEvent({ type: 'TEXT_MESSAGE_START', messageId: 'm1', role: 'assistant' }));
        controller.enqueue(sseEvent({ type: 'TEXT_MESSAGE_CONTENT', messageId: 'm1', delta: 'Sprawdź nuty' }));
        controller.enqueue(sseEvent({ type: 'TEXT_MESSAGE_END', messageId: 'm1' }));
        // RUN_FINISHED with interrupt outcome and interrupt IDs
        controller.enqueue(sseEvent({
          type: 'RUN_FINISHED',
          threadId: 't1',
          runId: 'r1',
          outcome: { type: 'interrupt', interrupts: [{ id: 'interrupt-abc-123', reason: 'waiting_for_input' }] },
        }));
        controller.close();
      },
    });
    mockFetch(stream);

    const events: AgentEvent[] = [];
    await service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    // Should emit interrupt with interruptIds
    const interrupts = events.filter((e) => e.type === 'interrupt');
    expect(interrupts).toHaveLength(1);
    expect(interrupts[0]).toEqual({
      type: 'interrupt',
      waitingForUser: true,
      interruptIds: ['interrupt-abc-123'],
    });

    // Should NOT emit interrupt-resolved (that's for success)
    expect(events.some((e) => e.type === 'interrupt-resolved')).toBe(false);

    // Should emit done after interrupt
    expect(events.filter((e) => e.type === 'done')).toHaveLength(1);

    // Text should be preserved
    expect(events.some((e) => e.type === 'token' && e.text === 'Sprawdź nuty')).toBe(true);
  });

  it('RUN_FINISHED success → emit interrupt-resolved + done, no interrupt', async () => {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(sseEvent({ type: 'RUN_STARTED', threadId: 't1', runId: 'r1' }));
        controller.enqueue(sseEvent({ type: 'TEXT_MESSAGE_START', messageId: 'm1', role: 'assistant' }));
        controller.enqueue(sseEvent({ type: 'TEXT_MESSAGE_CONTENT', messageId: 'm1', delta: 'Oto skala C-dur' }));
        controller.enqueue(sseEvent({ type: 'TEXT_MESSAGE_END', messageId: 'm1' }));
        // RUN_FINISHED with success outcome
        controller.enqueue(sseEvent({
          type: 'RUN_FINISHED',
          threadId: 't1',
          runId: 'r1',
          outcome: { type: 'success' },
        }));
        controller.close();
      },
    });
    mockFetch(stream);

    const events: AgentEvent[] = [];
    await service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    // Should emit interrupt-resolved
    expect(events.some((e) => e.type === 'interrupt-resolved')).toBe(true);

    // Should NOT emit interrupt
    expect(events.some((e) => e.type === 'interrupt')).toBe(false);

    // Should emit done
    expect(events.filter((e) => e.type === 'done')).toHaveLength(1);
  });

  it('RUN_FINISHED with multiple interrupts → all IDs captured', async () => {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(sseEvent({ type: 'RUN_STARTED', threadId: 't1', runId: 'r1' }));
        controller.enqueue(sseEvent({
          type: 'RUN_FINISHED',
          threadId: 't1',
          runId: 'r1',
          outcome: {
            type: 'interrupt',
            interrupts: [
              { id: 'interrupt-1', reason: 'approval_needed' },
              { id: 'interrupt-2', reason: 'missing_value' },
            ],
          },
        }));
        controller.close();
      },
    });
    mockFetch(stream);

    const events: AgentEvent[] = [];
    await service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const interrupts = events.filter((e) => e.type === 'interrupt');
    expect(interrupts).toHaveLength(1);
    expect(interrupts[0]).toEqual({
      type: 'interrupt',
      waitingForUser: true,
      interruptIds: ['interrupt-1', 'interrupt-2'],
    });
  });

  it('ChatBody with resume → sends resume entries to runAgent', async () => {
    // We'll capture the runAgent parameters by inspecting the fetch call
    let capturedBody: unknown = null;
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      capturedBody = JSON.parse(init.body as string);
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(sseEvent({ type: 'RUN_STARTED', threadId: 't1', runId: 'r1' }));
          controller.enqueue(sseEvent({
            type: 'RUN_FINISHED',
            threadId: 't1',
            runId: 'r1',
            outcome: { type: 'success' },
          }));
          controller.close();
        },
      });
      return new Response(stream, { headers: { 'Content-Type': 'text/event-stream' } });
    }));

    const resumeBody: ChatBody = {
      ...DEFAULT_BODY,
      type: 'resume',
      resume: ['interrupt-abc-123'],
    };

    const events: AgentEvent[] = [];
    await service.sendAgUi(resumeBody, (e) => events.push(e));

    // Verify the resume entries were sent in the request body
    expect(capturedBody).not.toBeNull();
    const body = capturedBody as Record<string, unknown>;
    // The AG-UI protocol sends resume entries at top level
    expect(body).toHaveProperty('resume');
    expect((body as any).resume).toEqual([
      { interruptId: 'interrupt-abc-123', status: 'resolved' },
    ]);
  });

  it('ChatBody without resume → no resume entries sent', async () => {
    let capturedBody: unknown = null;
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      capturedBody = JSON.parse(init.body as string);
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(sseEvent({ type: 'RUN_STARTED', threadId: 't1', runId: 'r1' }));
          controller.enqueue(sseEvent({
            type: 'RUN_FINISHED',
            threadId: 't1',
            runId: 'r1',
            outcome: { type: 'success' },
          }));
          controller.close();
        },
      });
      return new Response(stream, { headers: { 'Content-Type': 'text/event-stream' } });
    }));

    const events: AgentEvent[] = [];
    await service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    expect(capturedBody).not.toBeNull();
    const body = capturedBody as Record<string, unknown>;
    // No resume entries when ChatBody.resume is undefined
    expect(body).not.toHaveProperty('resume');
  });
});
