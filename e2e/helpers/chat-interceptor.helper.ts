import { Page } from '@playwright/test';

/** A captured POST /api/chat request for later verification. */
export interface CapturedChatRequest {
  threadId: string;
  lessonMode: boolean;
  text: string;
}

/**
 * Mock all chat-related API endpoints and capture POST /api/chat requests.
 *
 * - POST /api/chat → returns a mock SSE stream with a domain command for D-dur
 * - GET  /api/chat/threads/* → 404 (no saved sessions)
 * - PUT  /api/chat/threads/* → 200 (save success)
 * - DELETE /api/chat/threads/* → 200 (delete success)
 *
 * @returns An array that accumulates captured chat request bodies.
 */
export async function mockChatApi(page: Page): Promise<CapturedChatRequest[]> {
  const requests: CapturedChatRequest[] = [];

  // Main chat POST endpoint — exact match via regex
  await page.route(/\/api\/chat$/, async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fulfill({ status: 404 });
      return;
    }

    const body = JSON.parse(route.request().postData() || '{}');
    requests.push({
      threadId: body.threadId,
      lessonMode: body.lessonMode,
      text: body.text,
    });

    // Return a mock SSE stream:
    // 1. A token to show in the chat
    // 2. A domain command to show D-dur on the fretboard
    // 3. Done signal
    const sseBody = [
      '{"type":"token","text":"Oto skala D-dur na gryfie:"}',
      '{"type":"domain-command","command":{"type":"show-pattern","patternType":"scale","patternName":"major","rootNote":"D"}}',
      '{"type":"done"}',
    ].join('\n');

    await route.fulfill({
      status: 200,
      contentType: 'text/event-stream',
      body: sseBody,
    });
  });

  // Session state endpoints (threads)
  await page.route('**/api/chat/threads/**', async (route) => {
    const method = route.request().method();
    if (method === 'GET') {
      // No saved sessions — return 404 so the app creates a new thread
      await route.fulfill({ status: 404 });
    } else {
      // PUT (save) or DELETE (clear) — return success
      await route.fulfill({ status: 200 });
    }
  });

  return requests;
}