import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { DomainState } from '../domain/state';
import { ChatMessage } from '../chat/models';

export interface SessionStateData {
  domainState: DomainState;
  messages: ChatMessage[];
  lessonId?: string;
  waitingForUser?: boolean;
  exerciseId?: string | null;
  /** Interrupt IDs from AG-UI pauses, used for resume[] on checkpoint recovery. */
  interruptIds?: string[];
}

@Injectable({ providedIn: 'root' })
export class SessionStateService {
  private baseUrl = environment.apiUrl;

  async saveSession(
    threadId: string,
    state: SessionStateData,
  ): Promise<void> {
    const response = await fetch(
      `${this.baseUrl}/api/chat/threads/${encodeURIComponent(threadId)}/state`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(state),
      },
    );

    if (!response.ok) {
      throw new Error(`Failed to save session state: HTTP ${response.status}`);
    }
  }

  async loadSession(threadId: string): Promise<SessionStateData | null> {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/chat/threads/${encodeURIComponent(threadId)}/state`,
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        },
      );

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        throw new Error(`Failed to load session state: HTTP ${response.status}`);
      }

      return await response.json() as SessionStateData;
    } catch {
      return null;
    }
  }

  /**
   * Find the latest threadId for a given lesson.
   * Returns null if no thread exists for this lesson.
   */
  async findThreadByLesson(lessonId: string): Promise<string | null> {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/chat/threads/by-lesson/${encodeURIComponent(lessonId)}`,
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        },
      );

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        return null;
      }

      const data = await response.json() as { threadId: string };
      return data.threadId;
    } catch {
      return null;
    }
  }

  /**
   * Find the latest Free Chat thread (thread with lessonId=null).
   * Returns null if no Free Chat thread exists.
   */
  async findFreeChatThread(): Promise<string | null> {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/chat/threads/free-chat`,
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        },
      );

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        return null;
      }

      const data = await response.json() as { threadId: string };
      return data.threadId;
    } catch {
      return null;
    }
  }

  async clearSession(threadId: string): Promise<void> {
    const response = await fetch(
      `${this.baseUrl}/api/chat/threads/${encodeURIComponent(threadId)}/state`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      },
    );

    if (!response.ok) {
      throw new Error(`Failed to clear session state: HTTP ${response.status}`);
    }
  }
}