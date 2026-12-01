# BE: Markdown content type w odpowiedziach AI

**Źródło:** [`c:/code/Guitar-neck-app/guitar-neck-agent/BACKLOG.md`](file:///C:/code/Guitar-neck-app/guitar-neck-agent/BACKLOG.md) — "Markdown content type w odpowiedziach AI"
**FE odpowiednik:** P21 (Renderowanie Markdown) — wdrożone

## Motivation

Frontend (P21) renderuje Markdown we wszystkich wiadomościach AI, ale nie wie na pewno, czy odpowiedź zawiera Markdown czy czysty tekst. Backend powinien jawnie oznaczać format treści.

## Pliki do zmiany

| Plik | Zmiana |
|------|--------|
| `src/types/contract.ts` | Dodać `contentType` do `ChatResponseEvent` (w event `token`) |
| `src/routes/chat.ts` | Ustawić `contentType: 'text/markdown'` przy emisji tokena |
| `src/routes/chat.spec.ts` | **NOWY** — test że token event zawiera `contentType` |

## Szczegóły

### 1. `src/types/contract.ts`

Obecnie:
```typescript
export type ChatResponseEvent =
  | { type: "token"; text: string }
  | { type: "domain-command"; command: DomainCommand }
  | { type: "interrupt"; waitingForUser: boolean }
  | { type: "error"; message: string }
  | { type: "done" };
```

Po zmianie:
```typescript
export type ChatResponseEvent =
  | { type: "token"; text: string; contentType?: 'text/markdown' | 'text/plain' }
  | { type: "domain-command"; command: DomainCommand }
  | { type: "interrupt"; waitingForUser: boolean }
  | { type: "error"; message: string }
  | { type: "done" };
```

`contentType` jest opcjonalny (`?`) — backward compatible. Stare odpowiedzi bez `contentType` są traktowane jako `text/plain` przez frontend.

### 2. `src/routes/chat.ts`

W miejscu gdzie emitowany jest token z `finalText` (linia 138-142):

```typescript
if (finalText) {
  emit({
    type: "token",
    text: finalText,
    contentType: 'text/markdown',  // <-- dodane
  });
}
```

### 3. `src/routes/chat.spec.ts` — NOWY

Test jednostkowy sprawdzający strukturę typu `ChatResponseEvent`:

```typescript
import { describe, it, expect } from "vitest";
import type { ChatResponseEvent } from "../types/contract";

describe("ChatResponseEvent", () => {
  it("token event może zawierać contentType", () => {
    const event: ChatResponseEvent = {
      type: "token",
      text: "**hello**",
      contentType: "text/markdown",
    };
    expect(event.type).toBe("token");
    expect(event.contentType).toBe("text/markdown");
  });

  it("token event działa bez contentType (backward compat)", () => {
    const event: ChatResponseEvent = {
      type: "token",
      text: "hello",
    };
    expect(event.type).toBe("token");
    expect(event.contentType).toBeUndefined();
  });
});
```

## Kolejność implementacji

1. `src/types/contract.ts` — dodać `contentType` do token event
2. `src/routes/chat.ts` — ustawić `contentType: 'text/markdown'`
3. `src/routes/chat.spec.ts` — testy
4. `npm test` — verify

## Notatka o FE

Frontend (P21) już renderuje wszystkie wiadomości przez `renderMarkdown()`. `contentType` z backendu pozwoli w przyszłości warunkowo wyłączyć renderowanie dla `text/plain`, ale na razie nie jest to krytyczne — renderMarkdown bezpiecznie obsługuje czysty tekst (owija w `<p>`).

## Done when

- `ChatResponseEvent` token event ma opcjonalne `contentType`
- Backend ustawia `contentType: 'text/markdown'` dla odpowiedzi AI
- Test weryfikuje strukturę eventu z contentType
- `npm test` succeeds