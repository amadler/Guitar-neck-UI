/**
 * Standalone test for ChatApiService.sendAgUi finalization logic.
 *
 * Tests the emitTerminal guard and all error/abort/disconnect paths
 * using a mock HttpAgent. Does NOT import Angular or @ag-ui/client
 * directly — the module under test is isolated via vi.mock.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ─── All mocks hoisted to top ───────────────────────────────────────────

vi.mock('@angular/core', () => ({
  Injectable: () => () => {},
  inject: () => {},
}));

vi.mock('@ag-ui/client', () => ({ HttpAgent: vi.fn() }));
vi.mock('@ag-ui/core', () => ({}));
vi.mock('@ag-ui/encoder', () => ({}));
vi.mock('@ag-ui/proto', () => ({}));
vi.mock('zod', () => ({ z: {} }));

vi.mock('../../environments/environment', () => ({
  environment: {
    production: false,
    apiUrl: 'http://test.local',
    features: { chatEnabled: true, useAgUi: true },
  },
}));

vi.mock('../domain/commands', () => ({ DomainCommand: {} }));
vi.mock('../domain/state', () => ({ DomainState: {} }));

// ─── SUT ────────────────────────────────────────────────────────────────

import { ChatApiService } from './chat-api.service';
import type { AgentEvent, ChatBody } from './chat-api.service';
import type { DomainState } from '../domain/state';
import { HttpAgent } from '@ag-ui/client';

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
  text: 'hello',
  domainState: DEFAULT_STATE,
  lessonMode: false,
};

function createService(): ChatApiService {
  const s = new ChatApiService();
  (s as any).baseUrl = 'http://test.local';
  return s;
}

/**
 * Factory that makes mockAgent.runAgent capture the subscriber.
 * Returns the subscriber object so tests can fire callbacks manually.
 */
function captureSubscriber(
  mockAgent: { runAgent: ReturnType<typeof vi.fn> },
): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    mockAgent.runAgent.mockImplementation(
      (_params: unknown, subscriber: Record<string, unknown>) => {
        resolve(subscriber);
        return Promise.resolve();
      },
    );
  });
}

// ─── Tests ──────────────────────────────────────────────────────────────

describe('sendAgUi finalizacja tury', () => {
  let service: ChatApiService;
  let mockAgent: {
    runAgent: ReturnType<typeof vi.fn>;
    abortController: AbortController;
    addMessage: ReturnType<typeof vi.fn>;
    threadId: string;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    const abortController = new AbortController();
    mockAgent = {
      runAgent: vi.fn(),
      abortController,
      addMessage: vi.fn(),
      threadId: '',
    };
    (HttpAgent as unknown as ReturnType<typeof vi.fn>).mockReturnValue(mockAgent);

    service = createService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ═══════════════════════════════════════════════════════════════════
  //  1. runAgent resolves, NO terminal event → error
  // ═══════════════════════════════════════════════════════════════════
  it('urwany strumień → error, tekst zachowany', async () => {
    mockAgent.runAgent.mockResolvedValue(undefined);

    const events: AgentEvent[] = [];
    await service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const errors = events.filter((e): e is AgentEvent & { type: 'error' } => e.type === 'error');
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain('przerwane');

    expect(events.filter((e) => e.type === 'done')).toHaveLength(0);
  });

  // ═══════════════════════════════════════════════════════════════════
  //  2. onRunErrorEvent AFTER abort → done, no error
  // ═══════════════════════════════════════════════════════════════════
  it('celowy abort → done, brak błędu', async () => {
    const subPromise = captureSubscriber(mockAgent);

    const events: AgentEvent[] = [];
    const sendPromise = service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const sub = await subPromise;
    expect(sub.onRunErrorEvent).toBeDefined();

    // Simulate: user calls abortRun(), then SDK fires RUN_ERROR
    mockAgent.abortController.abort();
    (sub.onRunErrorEvent as any)({ event: { type: 'RUN_ERROR', message: 'Aborted' } });

    await sendPromise;

    expect(events.filter((e) => e.type === 'error')).toHaveLength(0);
    expect(events.filter((e) => e.type === 'done')).toHaveLength(1);
  });

  // ═══════════════════════════════════════════════════════════════════
  //  3. onRunErrorEvent WITHOUT abort → error, no done
  // ═══════════════════════════════════════════════════════════════════
  it('RUN_ERROR → jeden error, brak done', async () => {
    const subPromise = captureSubscriber(mockAgent);

    const events: AgentEvent[] = [];
    const sendPromise = service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const sub = await subPromise;
    expect(sub.onRunErrorEvent).toBeDefined();

    // Genuine error — abort controller NOT aborted
    (sub.onRunErrorEvent as any)({ event: { type: 'RUN_ERROR', message: 'Server failure' } });

    await sendPromise;

    const errors = events.filter((e) => e.type === 'error');
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain('Server failure');
    expect(events.filter((e) => e.type === 'done')).toHaveLength(0);
  });

  // ═══════════════════════════════════════════════════════════════════
  //  4. onRunFailed (connection error) → error, no done
  // ═══════════════════════════════════════════════════════════════════
  it('fetch odrzuca → jeden error przez onRunFailed', async () => {
    const subPromise = captureSubscriber(mockAgent);

    const events: AgentEvent[] = [];
    const sendPromise = service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const sub = await subPromise;
    expect(sub.onRunFailed).toBeDefined();

    (sub.onRunFailed as any)({ error: new Error('Connection refused') });

    await sendPromise;

    expect(events.filter((e) => e.type === 'error')).toHaveLength(1);
    expect(events.filter((e) => e.type === 'done')).toHaveLength(0);
  });

  // ═══════════════════════════════════════════════════════════════════
  //  5. onRunFinishedEvent (success) → done
  // ═══════════════════════════════════════════════════════════════════
  it('RUN_FINISHED → done, brak błędu', async () => {
    const subPromise = captureSubscriber(mockAgent);

    const events: AgentEvent[] = [];
    const sendPromise = service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const sub = await subPromise;
    expect(sub.onRunFinishedEvent).toBeDefined();

    (sub.onRunFinishedEvent as any)({ outcome: 'success' });

    await sendPromise;

    expect(events.filter((e) => e.type === 'error')).toHaveLength(0);
    expect(events.filter((e) => e.type === 'done')).toHaveLength(1);
  });

  // ═══════════════════════════════════════════════════════════════════
  //  6. emitTerminal guard: subscriber + catch double fire
  // ═══════════════════════════════════════════════════════════════════
  it('podwójny terminal → tylko jeden event', async () => {
    mockAgent.runAgent.mockImplementation(
      (_params: unknown, subscriber: Record<string, unknown>) =>
        new Promise<void>((_resolve, reject) => {
          (subscriber.onRunFailed as any)({ error: new Error('Connection lost') });
          reject(new Error('Connection lost'));
        }),
    );

    const events: AgentEvent[] = [];
    await service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    expect(events.filter((e) => e.type === 'error')).toHaveLength(1);
  });

  // ═══════════════════════════════════════════════════════════════════
  //  7. onRunFailed with AbortError → done, no error
  // ═══════════════════════════════════════════════════════════════════
  it('onRunFailed z AbortError → done, brak błędu', async () => {
    const subPromise = captureSubscriber(mockAgent);

    const events: AgentEvent[] = [];
    const sendPromise = service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const sub = await subPromise;
    expect(sub.onRunFailed).toBeDefined();

    // AbortError — SDK aborted the run
    (sub.onRunFailed as any)({ error: new DOMException('The operation was aborted', 'AbortError') });

    await sendPromise;

    expect(events.filter((e) => e.type === 'error')).toHaveLength(0);
    expect(events.filter((e) => e.type === 'done')).toHaveLength(1);
  });
});