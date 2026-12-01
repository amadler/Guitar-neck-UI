import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SessionStateService, SessionStateData } from './session-state.service';
import { DomainState } from '../domain/state';

describe('SessionStateService', () => {
  let service: SessionStateService;
  let mockFetch: ReturnType<typeof vi.fn>;

  const mockDomainState: DomainState = {
    mode: 'scale',
    aiModeEnabled: true,
    displayMode: null,
    rootNote: 'C',
    patternName: 'major',
    fretRange: { min: 0, max: 12 },
    enabledStrings: [true, true, true, true, true, true],
    markerDisplayMode: 'interval-colors',
    exerciseMode: false,
  };

  const mockSessionData: SessionStateData = {
    domainState: mockDomainState,
    messages: [
      { role: 'user', text: 'Hello' },
      { role: 'assistant', text: 'Hi there!' },
    ],
    lessonId: 'interwaly',
    waitingForUser: false,
    exerciseId: null,
  };

  beforeEach(() => {
    mockFetch = vi.fn();
    vi.stubGlobal('fetch', mockFetch);
    service = new SessionStateService();
  });

  describe('saveSession', () => {
    it('should send PUT request with session data', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true });

      await service.saveSession('thread-123', mockSessionData);

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/chat/threads/thread-123/state',
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(mockSessionData),
        },
      );
    });

    it('should throw on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });

      await expect(
        service.saveSession('thread-123', mockSessionData),
      ).rejects.toThrow('Failed to save session state: HTTP 500');
    });
  });

  describe('loadSession', () => {
    it('should return session data on 200', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockSessionData,
      });

      const result = await service.loadSession('thread-123');

      expect(result).toEqual(mockSessionData);
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/chat/threads/thread-123/state',
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        },
      );
    });

    it('should return null on 404', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
      });

      const result = await service.loadSession('thread-123');

      expect(result).toBeNull();
    });

    it('should return null on network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await service.loadSession('thread-123');

      expect(result).toBeNull();
    });
  });

  describe('clearSession', () => {
    it('should send DELETE request', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true });

      await service.clearSession('thread-123');

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/chat/threads/thread-123/state',
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        },
      );
    });

    it('should throw on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({ ok: false, status: 403 });

      await expect(
        service.clearSession('thread-123'),
      ).rejects.toThrow('Failed to clear session state: HTTP 403');
    });
  });
});