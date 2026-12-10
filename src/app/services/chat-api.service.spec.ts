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
});
