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
  onInterrupt?: (waitingForUser: boolean) => void,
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
    };

    await agentApi.send(
      body,
      (event) => {
        switch (event.type) {
          case 'token':
            accumulatedText += event.text;

            if (options.showAssistantOutput) {
              updateLastAssistant(state.messages, {
                text: accumulatedText,
              });
            }
            break;

          case 'domain-command': {
            onDomainCommand?.(event.command);
            onSave?.();
            // Add to last assistant message as clickable history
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
            onInterrupt?.(event.waitingForUser);
            onSave?.();
            break;

          case 'error':
            if (options.showAssistantOutput) {
              showError(state.messages, event.message);
              onSave?.();
            }
            break;

          case 'done':
            if (options.showAssistantOutput) {
              updateLastAssistant(state.messages, {
                streaming: false,
              });
              onSave?.();
            }
            break;
        }
      },
    );
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Nieznany błąd';

    if (options.showAssistantOutput) {
      showError(state.messages, errorMsg);
      onSave?.();
    }
  } finally {
    state.loading.set(false);

    // Send any message that was queued while loading
    const pending = state.pendingMessage.value;
    state.pendingMessage.value = null;
    if (pending) {
      await processStream(agentApi, pending, { showUserInput: true, showAssistantOutput: true }, state, getDomainState, onDomainCommand, onSave, onInterrupt);
    }
  }
}