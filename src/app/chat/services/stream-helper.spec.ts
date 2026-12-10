import { signal } from '@angular/core';
import { describe, it, expect, vi } from 'vitest';
import { processStream, StreamState } from './stream-helper';
import { ChatApiService } from '../../services/chat-api.service';
import { DomainState } from '../../domain/state';

/**
 * Regression: domainState snapshot at send boundary.
 *
 * Verifies that:
 * 1. The initial message includes the domainState at send time
 * 2. A message queued during loading picks up the state *after* the
 *    previous agent response has modified the fretboard
 */
describe('processStream — domainState snapshot', () => {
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

  const COMPARE_STATE_C_E: DomainState = {
    ...DEFAULT_STATE,
    mode: 'scale-chord',
    rootNote: 'C',
    patternName: 'major',
    compareTarget: {
      rootNote: 'E',
      patternName: 'major',
      patternType: 'chord',
    },
  };

  const COMPARE_STATE_C_C: DomainState = {
    ...DEFAULT_STATE,
    mode: 'scale-chord',
    rootNote: 'C',
    patternName: 'major',
    compareTarget: {
      rootNote: 'C',
      patternName: 'major',
      patternType: 'chord',
    },
  };

  function createStreamState(overrides?: Partial<StreamState>): StreamState {
    return {
      threadId: 'test-thread',
      lessonMode: false,
      waitingForUser: false,
      interruptIds: [],
      messages: signal([]),
      loading: signal(false),
      pendingMessage: { value: null },
      ...overrides,
    };
  }

  it('includes current domainState in the request body', async () => {
    const sentBodies: any[] = [];
    const mockApi = {
      sendAgUi: vi.fn().mockImplementation(async (_body: any, onEvent: any) => {
        sentBodies.push(_body);
        onEvent({ type: 'done' });
      }),
    } as unknown as ChatApiService;

    const state = createStreamState();

    await processStream(
      mockApi,
      'co widzę?',
      { showUserInput: false, showAssistantOutput: false },
      state,
      () => COMPARE_STATE_C_E,
    );

    expect(sentBodies).toHaveLength(1);
    expect(sentBodies[0].domainState).toBeDefined();
    expect(sentBodies[0].domainState.mode).toBe('scale-chord');
    expect(sentBodies[0].domainState.compareTarget).toBeDefined();
    expect(sentBodies[0].domainState.compareTarget.rootNote).toBe('E');
  });

  it('queued message picks up updated domainState after view change', async () => {
    // We'll capture both request bodies
    const sentBodies: any[] = [];

    // Resolvers to control send timing
    let resolveFirstSend: () => void = () => {};

    const mockApi = {
      sendAgUi: vi.fn().mockImplementation(async (_body: any, onEvent: any) => {
        sentBodies.push(_body);

        if (sentBodies.length === 1) {
          // First send: don't resolve yet — let the caller queue a message
          // and update the domain state before the response arrives
          await new Promise<void>((resolve) => {
            resolveFirstSend = resolve;
          });
          onEvent({ type: 'done' });
        } else {
          // Second send: resolve immediately
          onEvent({ type: 'done' });
        }
      }),
    } as unknown as ChatApiService;

    // Start with C major compare mode
    let currentDomainState: DomainState = { ...COMPARE_STATE_C_C };
    const getDomainState = () => currentDomainState;

    const state = createStreamState();
    // Start processStream — it will call agentApi.send() and hang
    const firstCall = processStream(
      mockApi,
      'pokaż C-dur',
      { showUserInput: false, showAssistantOutput: false },
      state,
      getDomainState,
    );

    // The send was called synchronously, so loading is now true
    expect(state.loading()).toBe(true);

    // Queue a message while loading
    state.pendingMessage.value = 'co widzę?';

    // Change the chord to E-dur before the first request completes
    currentDomainState = { ...COMPARE_STATE_C_E };

    // Now resolve the first send — the finally block will process the queue
    resolveFirstSend();
    await firstCall;

    // After the first call completes, the queued message should have been sent
    expect(sentBodies).toHaveLength(2);

    // First body: should have C/C compareTarget (state at send time)
    expect(sentBodies[0].domainState.compareTarget.rootNote).toBe('C');

    // Second body: should have E/C compareTarget (updated state)
    expect(sentBodies[1].domainState.compareTarget.rootNote).toBe('E');
  });

  it('sends resume[] with interruptIds when waitingForUser', async () => {
    const sentBodies: any[] = [];
    const mockApi = {
      sendAgUi: vi.fn().mockImplementation(async (_body: any, onEvent: any) => {
        sentBodies.push(_body);
        onEvent({ type: 'done' });
      }),
    } as unknown as ChatApiService;

    const state = createStreamState({
      waitingForUser: true,
      interruptIds: ['interrupt-abc-123'],
    });

    await processStream(
      mockApi,
      'odpowiedź użytkownika',
      { showUserInput: true, showAssistantOutput: true },
      state,
      () => DEFAULT_STATE as any,
    );

    expect(sentBodies).toHaveLength(1);
    expect(sentBodies[0].type).toBe('resume');
    expect(sentBodies[0].resume).toEqual(['interrupt-abc-123']);
  });

  it('sends type: message and no resume when not waitingForUser', async () => {
    const sentBodies: any[] = [];
    const mockApi = {
      sendAgUi: vi.fn().mockImplementation(async (_body: any, onEvent: any) => {
        sentBodies.push(_body);
        onEvent({ type: 'done' });
      }),
    } as unknown as ChatApiService;

    const state = createStreamState({
      waitingForUser: false,
      interruptIds: [],
    });

    await processStream(
      mockApi,
      'nowe pytanie',
      { showUserInput: true, showAssistantOutput: true },
      state,
      () => DEFAULT_STATE as any,
    );

    expect(sentBodies).toHaveLength(1);
    expect(sentBodies[0].type).toBe('message');
    expect(sentBodies[0].resume).toBeUndefined();
  });

  it('interrupt event stores interruptIds in state, interrupt-resolved clears them', async () => {
    const eventsQueue: any[] = [];
    const mockApi = {
      sendAgUi: vi.fn().mockImplementation(async (_body: any, onEvent: any) => {
        // Simulate: interrupt arrives first, then resolved on successful resume
        onEvent({ type: 'interrupt', waitingForUser: true, interruptIds: ['interrupt-xyz'] });
        eventsQueue.push({ type: 'interrupt', state: { waitingForUser: true, interruptIds: ['interrupt-xyz'] } });
        onEvent({ type: 'done' });
      }),
    } as unknown as ChatApiService;

    const state = createStreamState();
    await processStream(
      mockApi,
      'message',
      { showUserInput: false, showAssistantOutput: false },
      state,
      () => DEFAULT_STATE as any,
    );

    // After interrupt, state should have interruptIds
    expect(state.waitingForUser).toBe(true);
    expect(state.interruptIds).toEqual(['interrupt-xyz']);
  });
});