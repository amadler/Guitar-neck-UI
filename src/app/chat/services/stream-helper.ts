import { WritableSignal } from '@angular/core';
import { ChatMessage } from '../models';
import { DomainCommand } from '../../domain/commands';
import { DomainState } from '../../domain/state';
import { ChatApiService, ChatBody } from '../../services/chat-api.service';
import { addMessage, showError, updateLastAssistant, getCommandLabel } from './helpers';

export interface StreamState {
  threadId: string;
  lessonMode: boolean;
  lessonId?: string;
  waitingForUser: boolean;
  interruptIds: string[];
  messages: WritableSignal<ChatMessage[]>;
  loading: WritableSignal<boolean>;
  pendingMessage: { value: string | null };
}

export interface StreamOptions {
  showUserInput: boolean;
  showAssistantOutput: boolean;
}

/**
 * Shared pipeline for sending messages to the agent and processing the response.
 * Pure function — no service dependencies, all state passed explicitly.
 *
 * @param getDomainState — getter that returns the latest DomainState snapshot.
 *   Called lazily when building the ChatBody, so queued messages get the state
 *   *after* the previous agent response has modified the fretboard.
 *
 * @returns a save callback for the caller to persist state after changes
 */
export async function processStream(
  agentApi: ChatApiService,
  userMessage: string,
  options: StreamOptions,
  state: StreamState,
  getDomainState: () => DomainState,
  onDomainCommand?: (command: DomainCommand) => void,
  onSave?: () => void,
  onInterrupt?: (waitingForUser: boolean, interruptIds?: string[]) => void,
  useAgUi?: boolean,
): Promise<void> {
  if (state.loading()) return;
  state.loading.set(true);

  if (options.showUserInput) {
    addMessage(state.messages, { role: 'user', text: userMessage });
    onSave?.();
  }

  if (options.showAssistantOutput) {
    addMessage(state.messages, { role: 'assistant', text: '', streaming: true });
    onSave?.();
  }

  try {
    let accumulatedText = '';
    const body: ChatBody = {
      type: state.waitingForUser ? 'resume' : 'message',
      threadId: state.threadId,
      text: userMessage,
      domainState: getDomainState(),
      lessonMode: state.lessonMode,
      lessonId: state.lessonId ?? undefined,
      resume: state.interruptIds.length > 0 ? [...state.interruptIds] : undefined,
    };

    const onEvent = (event: import("../../services/chat-api.service").AgentEvent): void => {
      switch (event.type) {
        case 'token':
          accumulatedText += event.text;
          if (options.showAssistantOutput) {
            updateLastAssistant(state.messages, { text: accumulatedText });
          }
          break;

        case 'domain-command': {
          onDomainCommand?.(event.command);
          onSave?.();
          if (options.showAssistantOutput) {
            const label = getCommandLabel(event.command);
            if (label) {
              updateLastAssistant(state.messages, {
                domainCommands: [
                  ...(state.messages().at(-1)?.domainCommands ?? []),
                  { command: event.command, label },
                ],
              });
            }
          }
          break;
        }

        case 'interrupt':
          state.waitingForUser = event.waitingForUser;
          const ids = event.interruptIds ?? [];
          state.interruptIds = ids;
          onInterrupt?.(event.waitingForUser, ids);
          onSave?.();
          break;

        case 'interrupt-resolved':
          state.waitingForUser = false;
          state.interruptIds = [];
          onInterrupt?.(false, []);
          onSave?.();
          break;

        case 'error':
          if (options.showAssistantOutput) {
            // Preserve partial text, append error, stop streaming
            const lastText = state.messages().at(-1)?.text ?? '';
            updateLastAssistant(state.messages, {
              text: lastText
                ? `${lastText}\n\n_❌ ${event.message}_`
                : `❌ ${event.message}`,
              streaming: false,
            });
            onSave?.();
          }
          break;

        case 'done':
          if (options.showAssistantOutput) {
            updateLastAssistant(state.messages, { streaming: false });
            onSave?.();
          }
          break;
      }
    };

    if (useAgUi) {
      await agentApi.sendAgUi(body, onEvent);
    } else {
      await agentApi.send(body, onEvent);
    }
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Nieznany błąd';

    if (options.showAssistantOutput) {
      // Preserve partial text, append error, stop streaming
      const lastText = state.messages().at(-1)?.text ?? '';
      updateLastAssistant(state.messages, {
        text: lastText
          ? `${lastText}\n\n_❌ ${errorMsg}_`
          : `❌ ${errorMsg}`,
        streaming: false,
      });
      onSave?.();
    }
  } finally {
    state.loading.set(false);

    // Send any message that was queued while loading
    const pending = state.pendingMessage.value;
    state.pendingMessage.value = null;
    if (pending) {
      await processStream(agentApi, pending, { showUserInput: true, showAssistantOutput: true }, state, getDomainState, onDomainCommand, onSave, onInterrupt, useAgUi);
    }
  }
}