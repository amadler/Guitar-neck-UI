import { TestBed } from "@angular/core/testing";
import { of } from "rxjs";
import { ChatService } from "./chat.service";
import { FreeChatService } from "./free-chat.service";
import { LessonChatService } from "./lesson-chat.service";
import { DomainService } from "../../domain/domain.service";
import { ChatApiService } from "../../services/chat-api.service";
import { ProgressService } from "../../services/progress.service";

describe("ChatService (facade)", () => {
  let service: ChatService;
  let freeChat: FreeChatService;
  let lessonChat: LessonChatService;
  let mockDomainService: { execute: ReturnType<typeof vi.fn>; query: ReturnType<typeof vi.fn>; currentState: ReturnType<typeof vi.fn>; replaceState: ReturnType<typeof vi.fn> };
  let mockAgentApi: { sendAgUi: ReturnType<typeof vi.fn> };
  let mockProgressService: { updateProgress: ReturnType<typeof vi.fn>; saveExerciseResult: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockProgressService = {
      updateProgress: vi.fn().mockReturnValue(of(undefined)),
      saveExerciseResult: vi.fn().mockReturnValue(of(undefined)),
    };
    mockDomainService = {
      execute: vi.fn().mockReturnValue({ success: true, action: "test", message: "ok" }),
      query: vi.fn().mockReturnValue({ success: true, data: {} }),
      currentState: vi.fn().mockReturnValue({
        mode: 'scale',
        aiModeEnabled: false,
        displayMode: null,
        rootNote: 'C',
        patternName: 'major',
        fretRange: { min: 0, max: 12 },
        enabledStrings: [true, true, true, true, true, true],
        markerDisplayMode: 'interval-colors',
        exerciseMode: false,
      }),
      replaceState: vi.fn(),
    };
    mockAgentApi = {
      sendAgUi: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        ChatService,
        FreeChatService,
        LessonChatService,
        { provide: DomainService, useValue: mockDomainService },
        { provide: ChatApiService, useValue: mockAgentApi },
        { provide: ProgressService, useValue: mockProgressService },
      ],
    });

    service = TestBed.inject(ChatService);
    freeChat = TestBed.inject(FreeChatService);
    lessonChat = TestBed.inject(LessonChatService);
  });

  it("should have no active service initially", () => {
    expect(service.activeService).toBeNull();
  });

  it("should set active service and delegate send", async () => {
    service.setActiveService(freeChat);
    expect(service.activeService).toBe(freeChat);
  });

  it("should delegate send to the active service", async () => {
    mockAgentApi.sendAgUi.mockImplementation(async (_body: any, onEvent: any) => {
      onEvent({ type: "done" });
    });

    service.setActiveService(freeChat);
    await service.send("hello");

    expect(freeChat.messages().length).toBeGreaterThanOrEqual(1);
  });
});

describe("FreeChatService", () => {
  let service: FreeChatService;
  let mockDomainService: { currentState: ReturnType<typeof vi.fn> };
  let mockAgentApi: { sendAgUi: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockDomainService = {
      currentState: vi.fn().mockReturnValue({}),
    };
    mockAgentApi = {
      sendAgUi: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        FreeChatService,
        { provide: DomainService, useValue: mockDomainService },
        { provide: ChatApiService, useValue: mockAgentApi },
      ],
    });

    service = TestBed.inject(FreeChatService);
  });

  it("should be empty initially", () => {
    expect(service.messages()).toEqual([]);
    expect(service.loading()).toBe(false);
  });

  it("should add user message and assistant response on send", async () => {
    const responseText = "C-dur to skala: C, D, E, F, G, A, B.";
    mockAgentApi.sendAgUi.mockImplementation(async (_body: any, onEvent: any) => {
      onEvent({ type: "token", text: responseText });
      onEvent({ type: "done" });
    });

    await service.send("hello");

    expect(service.messages()).toHaveLength(2);
    expect(service.messages()[0]).toMatchObject({ role: "user", text: "hello" });
    expect(service.messages()[1]).toMatchObject({ role: "assistant", text: responseText });
  });

  it("should show error message on send failure", async () => {
    mockAgentApi.sendAgUi.mockRejectedValue(new Error("API not available"));

    await service.send("hello");

    expect(service.messages()).toHaveLength(2);
    expect(service.messages()[1].text).toContain("❌");
    expect(service.loading()).toBe(false);
  });

  it("should clear messages on clearChat", () => {
    service.messages.set([{ role: "user", text: "hello" }]);

    service.clearChat();

    expect(service.messages()).toEqual([]);
  });

  it("should queue message when loading is true", async () => {
    // Set loading to true to simulate an active stream
    (service as any).loading.set(true);

    // Send a message while loading — should be queued, not sent
    await service.send("queued message");

    // The message should NOT have been added to chat
    expect(service.messages()).toHaveLength(0);
  });

  it("should set loading to true at start and false at end", async () => {
    let loadingWasTrue = false;
    mockAgentApi.sendAgUi.mockImplementation(async (_body: any, onEvent: any) => {
      loadingWasTrue = service.loading();
      onEvent({ type: "done" });
    });

    await service.send("hello");

    expect(loadingWasTrue).toBe(true);
    expect(service.loading()).toBe(false);
  });
});

describe("LessonChatService", () => {
  let service: LessonChatService;
  let mockDomainService: { execute: ReturnType<typeof vi.fn>; currentState: ReturnType<typeof vi.fn>; replaceState: ReturnType<typeof vi.fn> };
  let mockAgentApi: { sendAgUi: ReturnType<typeof vi.fn> };
  let mockProgressService: { updateProgress: ReturnType<typeof vi.fn>; saveExerciseResult: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockProgressService = {
      updateProgress: vi.fn().mockReturnValue(of(undefined)),
      saveExerciseResult: vi.fn().mockReturnValue(of(undefined)),
    };
    mockDomainService = {
      execute: vi.fn().mockReturnValue({ success: true, action: "test", message: "ok" }),
      currentState: vi.fn().mockReturnValue({
        mode: 'scale',
        aiModeEnabled: false,
        displayMode: null,
        rootNote: 'C',
        patternName: 'major',
        fretRange: { min: 0, max: 12 },
        enabledStrings: [true, true, true, true, true, true],
        markerDisplayMode: 'interval-colors',
        exerciseMode: false,
      }),
      replaceState: vi.fn(),
    };
    mockAgentApi = {
      sendAgUi: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        LessonChatService,
        { provide: DomainService, useValue: mockDomainService },
        { provide: ChatApiService, useValue: mockAgentApi },
        { provide: ProgressService, useValue: mockProgressService },
      ],
    });

    service = TestBed.inject(LessonChatService);
  });

  it("should be empty initially", () => {
    expect(service.messages()).toEqual([]);
    expect(service.loading()).toBe(false);
  });

  it("should set _lessonMode to true on startLesson", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve("# Test lesson content"),
    });
    const mockRegistry = {
      getLesson: vi.fn().mockReturnValue({ id: 'test', title: 'Test', description: '', level: 'podstawowy' }),
    };
    (service as any).lessonRegistry = mockRegistry;
    mockAgentApi.sendAgUi.mockImplementation(async (_body: any, onEvent: any) => {
      onEvent({ type: "done" });
    });

    await service.startLesson('test');

    expect((service as any)._lessonMode).toBe(true);
    expect(mockProgressService.updateProgress).toHaveBeenCalledWith('test', { status: 'in_progress' });
  });

  it("should show error on startLesson when lesson not found", async () => {
    const mockRegistry = {
      getLesson: vi.fn().mockReturnValue(null),
    };
    (service as any).lessonRegistry = mockRegistry;

    await service.startLesson('nonexistent');

    expect(service.messages().length).toBeGreaterThanOrEqual(1);
    expect(service.messages()[0].text).toContain("❌");
  });

  it("should restore session on tryRestoreSession when session exists", async () => {
    const mockSessionState = {
      findThreadByLesson: vi.fn().mockResolvedValue('thread-123'),
      loadSession: vi.fn().mockResolvedValue({
        domainState: { mode: 'scale' },
        messages: [{ role: 'assistant', text: 'Witaj w lekcji!' }],
        lessonId: 'interwaly',
        waitingForUser: true,
        exerciseId: null,
      }),
      saveSession: vi.fn(),
      clearSession: vi.fn(),
    };
    (service as any).sessionState = mockSessionState;

    const result = await service.tryRestoreSession('interwaly');

    expect(result).toBe(true);
    expect(mockDomainService.replaceState).toHaveBeenCalled();
  });

  it("should return false on tryRestoreSession when no session exists", async () => {
    const mockSessionState = {
      findThreadByLesson: vi.fn().mockResolvedValue(null),
      loadSession: vi.fn(),
      saveSession: vi.fn(),
      clearSession: vi.fn(),
    };
    (service as any).sessionState = mockSessionState;

    const result = await service.tryRestoreSession('interwaly');

    expect(result).toBe(false);
  });

  it("should report exercise result on notifyExerciseSubmitted", async () => {
    (service as any)._lessonMode = true;
    (service as any)._lessonId = 'interwały';
    (service as any)._exerciseId = 'Find all fifths';
    mockDomainService.currentState.mockReturnValue({
      lastExerciseResult: { correct: [true], correctCount: 1, incorrectCount: 0 },
    });
    mockAgentApi.sendAgUi.mockImplementation(async (_body: any, onEvent: any) => {
      onEvent({ type: "done" });
    });

    await service.notifyExerciseSubmitted();

    expect(mockProgressService.saveExerciseResult).toHaveBeenCalledWith(
      'interwały',
      'Find all fifths',
      expect.objectContaining({ correct: [true] }),
    );
  });

  it("should add user message and assistant response on send", async () => {
    const responseText = "To jest tercja wielka od C.";
    mockAgentApi.sendAgUi.mockImplementation(async (_body: any, onEvent: any) => {
      onEvent({ type: "token", text: responseText });
      onEvent({ type: "done" });
    });

    await service.send("pokaż tercję");

    expect(service.messages()).toHaveLength(2);
    expect(service.messages()[0]).toMatchObject({ role: "user", text: "pokaż tercję" });
    expect(service.messages()[1]).toMatchObject({ role: "assistant", text: responseText });
  });

  it("should set loading to true at start and false at end", async () => {
    mockAgentApi.sendAgUi.mockImplementation(async (_body: any, onEvent: any) => {
      onEvent({ type: "done" });
    });

    const sendPromise = service.send("hello");

    expect(service.loading()).toBe(true);

    await sendPromise;

    expect(service.loading()).toBe(false);
  });
});

/**
 * Integration test: real StateGraph + interrupt + Command({ resume }).
 * This test builds a minimal LangGraph with the new architecture:
 *   action → waitForHuman → finish
 * interrupt() lives ONLY in waitForHuman, NOT in action.
 * This proves side effects execute exactly once before the pause.
 */
describe("StateGraph interrupt/resume integration", () => {
  it("should pause on interrupt and resume with Command — side effect executes once", async () => {
    const { StateGraph, Annotation, Command, interrupt, messagesStateReducer } = await import("@langchain/langgraph");
    const { MemorySaver } = await import("@langchain/langgraph-checkpoint");

    const callLog: string[] = [];

    const TestState = Annotation.Root({
      messages: Annotation<any[]>({
        reducer: messagesStateReducer,
        default: () => [],
      }),
      pendingPause: Annotation<{ type: string; toolName: string } | null>({
        reducer: (_, next) => next,
        default: () => null,
      }),
    });

    const actionNode = async (state: typeof TestState.State) => {
      callLog.push('action');
      return {
        messages: [],
        pendingPause: { type: 'lesson_step', toolName: 'test_tool' },
      };
    };

    const waitNode = async (state: typeof TestState.State) => {
      const answer = interrupt(state.pendingPause);
      callLog.push(`resume:${answer}`);
      return {
        messages: [],
        pendingPause: null,
      };
    };

    const finishNode = async (state: typeof TestState.State) => {
      callLog.push('finish');
      return { messages: [] };
    };

    const graph = new StateGraph(TestState)
      .addNode("action", actionNode)
      .addNode("waitForHuman", waitNode)
      .addNode("finish", finishNode)
      .addEdge("__start__", "action")
      .addConditionalEdges("action", (s: any) => s.pendingPause ? "waitForHuman" : "finish", {
        waitForHuman: "waitForHuman",
        finish: "finish",
      })
      .addEdge("waitForHuman", "finish")
      .compile({ checkpointer: new MemorySaver() });

    const threadConfig = { configurable: { thread_id: "test-integration-2" } };

    // ── First invocation ──
    const stream1 = await graph.streamEvents(
      { messages: [] },
      { ...threadConfig, version: "v3" },
    );

    for await (const _ of stream1) {
      // consume events
    }

    expect(stream1.interrupted).toBe(true);
    // 'action' must appear exactly ONCE — side effect does NOT re-execute
    expect(callLog).toEqual(['action']);

    // ── Resume ──
    const stream2 = await graph.streamEvents(
      new Command({ resume: 'dalej' }),
      { ...threadConfig, version: "v3" },
    );

    for await (const _ of stream2) {
      // consume events
    }

    expect(stream2.interrupted).toBe(false);

    expect(callLog).toEqual([
      'action',
      'resume:dalej',
      'finish',
    ]);
  });
});

/**
 * Integration test: simulate a real lesson scenario with two tool calls.
 * The graph should execute only ONE didactic tool, skip the second,
 * set pendingPause, and pause. After resume, the skipped tool should
 * NOT execute either.
 */
describe("Lesson graph didactic tool limiting", () => {
  it("should execute only one didactic tool per turn and skip the rest", async () => {
    const { StateGraph, Annotation, Command, interrupt, messagesStateReducer } = await import("@langchain/langgraph");
    const { MemorySaver } = await import("@langchain/langgraph-checkpoint");
    const { AIMessage, ToolMessage } = await import("@langchain/core/messages");

    const executeLog: string[] = [];
    let agentInvocationCount = 0;

    const LessonState = Annotation.Root({
      messages: Annotation<any[]>({
        reducer: messagesStateReducer,
        default: () => [],
      }),
      pendingPause: Annotation<{ type: string; toolName: string; payload?: unknown } | null>({
        reducer: (_, next) => next,
        default: () => null,
      }),
    });

    const LESSON_PAUSE_TOOLS = new Set(['show_interval', 'show_pattern']);

    // Simulate an agent that produces two tool calls on first invocation,
    // then no tool calls after resume (lesson step complete)
    const agentNode = async (state: typeof LessonState.State) => {
      agentInvocationCount++;
      if (agentInvocationCount === 1) {
        return {
          messages: [new AIMessage({
            content: '',
            tool_calls: [
              { name: 'show_interval', args: { rootNote: 'C', interval: '3' }, id: 'call_1' },
              { name: 'show_pattern', args: { patternType: 'scale', patternName: 'major', rootNote: 'C' }, id: 'call_2' },
            ],
          })],
        };
      }
      // After resume, agent produces no tool calls (lesson step complete)
      return {
        messages: [new AIMessage({ content: 'Dobra robota!' })],
      };
    };

    const toolsNode = async (state: typeof LessonState.State) => {
      const lastMsg = state.messages[state.messages.length - 1];
      if (!lastMsg?.tool_calls?.length) return { pendingPause: null };

      const results: any[] = [];
      let didacticExecuted = false;
      let pauseToolName: string | null = null;
      let pausePayload: unknown = null;

      for (const tc of lastMsg.tool_calls) {
        const isDidactic = LESSON_PAUSE_TOOLS.has(tc.name);

        if (isDidactic && didacticExecuted) {
          // Skip — create placeholder ToolMessage
          results.push(new ToolMessage({
            content: JSON.stringify({
              success: false,
              skipped: true,
              reason: 'Lesson paused after first didactic action.',
            }),
            tool_call_id: tc.id,
          }));
          continue;
        }

        // Execute
        executeLog.push(tc.name);
        results.push(new ToolMessage({
          content: JSON.stringify({ success: true, action: tc.name }),
          tool_call_id: tc.id,
        }));

        if (isDidactic) {
          didacticExecuted = true;
          pauseToolName = tc.name;
          pausePayload = tc.args;
        }
      }

      return {
        messages: results,
        pendingPause: pauseToolName
          ? { type: 'lesson_step', toolName: pauseToolName, payload: pausePayload }
          : null,
      };
    };

    const waitForHumanNode = async (state: typeof LessonState.State) => {
      const response = interrupt(state.pendingPause);
      return {
        messages: [],
        pendingPause: null,
      };
    };

    const graph = new StateGraph(LessonState)
      .addNode("agent", agentNode)
      .addNode("tools", toolsNode)
      .addNode("waitForHuman", waitForHumanNode)
      .addEdge("__start__", "agent")
      .addConditionalEdges("agent", (s: any) => {
        const last = s.messages[s.messages.length - 1];
        return last?.tool_calls?.length ? "tools" : "__end__";
      }, { tools: "tools", __end__: "__end__" })
      .addConditionalEdges("tools", (s: any) => s.pendingPause ? "waitForHuman" : "agent", {
        waitForHuman: "waitForHuman",
        agent: "agent",
      })
      .addEdge("waitForHuman", "agent")
      .compile({ checkpointer: new MemorySaver() });

    const threadConfig = { configurable: { thread_id: "test-didactic-limit-1" } };

    // ── First run: should execute show_interval, skip show_pattern, pause ──
    const stream1 = await graph.streamEvents(
      { messages: [] },
      { ...threadConfig, version: "v3" },
    );

    for await (const _ of stream1) {
      // consume
    }

    expect(stream1.interrupted).toBe(true);
    // Only show_interval should have executed
    expect(executeLog).toEqual(['show_interval']);

    // ── Resume with user response ──
    const stream2 = await graph.streamEvents(
      new Command({ resume: 'dlaczego?' }),
      { ...threadConfig, version: "v3" },
    );

    for await (const _ of stream2) {
      // consume
    }

    // After resume, show_interval should still have executed only once
    expect(executeLog).toEqual(['show_interval']);
    // The graph should have continued to agent node (which now produces no tool calls,
    // so the graph ends without interruption)
    expect(stream2.interrupted).toBe(false);
  });
});