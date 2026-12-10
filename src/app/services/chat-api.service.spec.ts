import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ─── Mocks must be at top level, hoisted by vitest ──────────────────────

vi.mock('@angular/core', () => ({
  Injectable: () => () => {},
  inject: () => {},
  Signal: class {},
  effect: () => {},
  signal: (v: any) => ({ set: () => {}, update: () => {}, asReadonly: () => {} }),
  WritableSignal: class {},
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

// Mock domain types to avoid transitive Angular imports
vi.mock('../domain/commands', () => ({ DomainCommand: {} }));
vi.mock('../domain/state', () => ({ DomainState: {} }));

import { ChatApiService } from './chat-api.service';
import type { AgentEvent, ChatBody } from './chat-api.service';
import type { DomainState } from '../domain/state';
import { HttpAgent } from '@ag-ui/client';

// ─── Shared state ───────────────────────────────────────────────────────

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

// ─── Factory ────────────────────────────────────────────────────────────

function createService(): ChatApiService {
  const s = new ChatApiService();
  (s as any).baseUrl = 'http://test.local';
  return s;
}

// ─── Tests ──────────────────────────────────────────────────────────────

describe('ChatApiService.sendAgUi — finalizacja tury', () => {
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

  // ── 1. runAgent resolves, no terminal event emitted → error ────────
  it('urwany strumień → error, tekst zachowany', async () => {
    mockAgent.runAgent.mockResolvedValue(undefined);

    const events: AgentEvent[] = [];
    await service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const errors = events.filter(
      (e): e is AgentEvent & { type: 'error' } => e.type === 'error',
    );
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain('przerwane');

    const dones = events.filter((e) => e.type === 'done');
    expect(dones).toHaveLength(0);
  });

  // ── 2. onRunErrorEvent fires with aborted controller → done ────────
  it('celowy abort → done, brak błędu', async () => {
    let resolveRunAgent: () => void = () => {};
    mockAgent.runAgent.mockImplementation(
      (_params: unknown, subscriber: Record<string, unknown>) =>
        new Promise<void>((resolve) => {
          resolveRunAgent = () => resolve();
          (mockAgent as any).__subscriber = subscriber;
        }),
    );

    const events: AgentEvent[] = [];
    const sendPromise = service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const sub = (mockAgent as any).__subscriber as Record<string, unknown>;
    expect(sub).toBeDefined();
    expect(sub.onRunErrorEvent).toBeDefined();

    // Simulate abort: abort the controller, then fire onRunErrorEvent
    mockAgent.abortController.abort();
    (sub.onRunErrorEvent as any)({
      event: { type: 'RUN_ERROR', message: 'Aborted' },
    });

    resolveRunAgent();
    await sendPromise;

    const errors = events.filter((e) => e.type === 'error');
    expect(errors).toHaveLength(0);

    const dones = events.filter((e) => e.type === 'done');
    expect(dones).toHaveLength(1);
  });

  // ── 3. onRunErrorEvent fires without abort → error ─────────────────
  it('RUN_ERROR → jeden error', async () => {
    let resolveRunAgent: () => void = () => {};
    mockAgent.runAgent.mockImplementation(
      (_params: unknown, subscriber: Record<string, unknown>) =>
        new Promise<void>((resolve) => {
          resolveRunAgent = () => resolve();
          (mockAgent as any).__subscriber = subscriber;
        }),
    );

    const events: AgentEvent[] = [];
    const sendPromise = service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const sub = (mockAgent as any).__subscriber as Record<string, unknown>;
    expect(sub).toBeDefined();

    // Fire RUN_ERROR — controller NOT aborted
    (sub.onRunErrorEvent as any)({
      event: { type: 'RUN_ERROR', message: 'Server failure' },
    });

    resolveRunAgent();
    await sendPromise;

    const errors = events.filter((e) => e.type === 'error');
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain('Server failure');
  });

  // ── 4. onRunFailed fires without abort → error ─────────────────────
  it('fetch odrzuca → jeden error przez onRunFailed', async () => {
    let resolveRunAgent: () => void = () => {};
    mockAgent.runAgent.mockImplementation(
      (_params: unknown, subscriber: Record<string, unknown>) =>
        new Promise<void>((resolve) => {
          resolveRunAgent = () => resolve();
          (mockAgent as any).__subscriber = subscriber;
        }),
    );

    const events: AgentEvent[] = [];
    const sendPromise = service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const sub = (mockAgent as any).__subscriber as Record<string, unknown>;
    expect(sub).toBeDefined();

    // Fire onRunFailed — not an abort
    (sub.onRunFailed as any)({ error: new Error('Connection refused') });

    resolveRunAgent();
    await sendPromise;

    const errors = events.filter((e) => e.type === 'error');
    expect(errors).toHaveLength(1);

    const dones = events.filter((e) => e.type === 'done');
    expect(dones).toHaveLength(0);
  });

  // ── 5. onRunFinishedEvent fires → done ──────────────────────────────
  it('RUN_FINISHED → done', async () => {
    let resolveRunAgent: () => void = () => {};
    mockAgent.runAgent.mockImplementation(
      (_params: unknown, subscriber: Record<string, unknown>) =>
        new Promise<void>((resolve) => {
          resolveRunAgent = () => resolve();
          (mockAgent as any).__subscriber = subscriber;
        }),
    );

    const events: AgentEvent[] = [];
    const sendPromise = service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const sub = (mockAgent as any).__subscriber as Record<string, unknown>;
    expect(sub).toBeDefined();

    // Fire RUN_FINISHED (success)
    (sub.onRunFinishedEvent as any)({ outcome: 'success' });

    resolveRunAgent();
    await sendPromise;

    const errors = events.filter((e) => e.type === 'error');
    expect(errors).toHaveLength(0);

    const dones = events.filter((e) => e.type === 'done');
    expect(dones).toHaveLength(1);
  });

  // ── 6. emitTerminal guard: subscriber + catch double fire ──────────
  it('podwójny terminal → tylko jeden event', async () => {
    // runAgent rejects AFTER onRunFailed fires
    mockAgent.runAgent.mockImplementation(
      (_params: unknown, subscriber: Record<string, unknown>) =>
        new Promise<void>((_resolve, reject) => {
          // Fire onRunFailed first
          (subscriber.onRunFailed as any)({
            error: new Error('Connection lost'),
          });
          // Then reject the promise
          reject(new Error('Connection lost'));
        }),
    );

    const events: AgentEvent[] = [];
    await service.sendAgUi(DEFAULT_BODY, (e) => events.push(e));

    const errors = events.filter((e) => e.type === 'error');
    expect(errors).toHaveLength(1);
  });
});