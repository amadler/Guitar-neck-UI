import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from './auth.service';
import { AuthApiService } from '../services/auth-api.service';

describe('AuthService', () => {
  let service: AuthService;
  let mockApi: {
    changePassword: ReturnType<typeof vi.fn>;
    requestPasswordReset: ReturnType<typeof vi.fn>;
    resetPassword: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockApi = {
      changePassword: vi.fn().mockReturnValue(of({ ok: true })),
      requestPasswordReset: vi.fn().mockReturnValue(of({ ok: true })),
      resetPassword: vi.fn().mockReturnValue(of({ ok: true })),
      logout: vi.fn().mockReturnValue(of(undefined)),
    };

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: AuthApiService, useValue: mockApi },
        { provide: Router, useValue: { navigate: vi.fn() } },
      ],
    });

    service = TestBed.inject(AuthService);
  });

  it('changePassword should delegate to the API', () => {
    service.changePassword('current-pass', 'new-pass').subscribe();
    expect(mockApi.changePassword).toHaveBeenCalledWith('current-pass', 'new-pass');
  });

  it('requestPasswordReset should delegate to the API', () => {
    service.requestPasswordReset('user@example.com').subscribe();
    expect(mockApi.requestPasswordReset).toHaveBeenCalledWith('user@example.com');
  });

  it('resetPassword should delegate to the API', () => {
    service.resetPassword('token-abc', 'new-pass').subscribe();
    expect(mockApi.resetPassword).toHaveBeenCalledWith('token-abc', 'new-pass');
  });
});