import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { of, firstValueFrom, Observable } from 'rxjs';
import { authGuard } from './auth.guard';
import { AuthService } from './auth.service';

describe('authGuard', () => {
  let mockAuth: {
    checkSession: ReturnType<typeof vi.fn>;
    isLoggedIn: boolean;
  };
  let mockRouter: { navigate: ReturnType<typeof vi.fn>; parseUrl: ReturnType<typeof vi.fn> };

  const callGuard = () => authGuard({} as never, {} as never);

  beforeEach(() => {
    mockAuth = {
      checkSession: vi.fn().mockReturnValue(of(null)),
      isLoggedIn: false,
    };
    mockRouter = { navigate: vi.fn(), parseUrl: vi.fn().mockReturnValue('/login' as unknown as UrlTree) };

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: mockAuth },
        { provide: Router, useValue: mockRouter },
      ],
    });
  });

  it('should allow access when logged in', async () => {
    mockAuth.isLoggedIn = true;

    const result = await firstValueFrom(
      TestBed.runInInjectionContext(() => callGuard()) as Observable<boolean | UrlTree>,
    );

    expect(result).toBe(true);
    expect(mockRouter.navigate).not.toHaveBeenCalled();
  });

  it('should redirect to /login when session is missing', async () => {
    mockAuth.isLoggedIn = false;

    const result = await firstValueFrom(
      TestBed.runInInjectionContext(() => callGuard()) as Observable<boolean | UrlTree>,
    );

    expect(mockRouter.parseUrl).toHaveBeenCalledWith('/login');
  });

  it('should call checkSession (GET /api/me) before deciding', async () => {
    mockAuth.isLoggedIn = true;

    await firstValueFrom(
      TestBed.runInInjectionContext(() => callGuard()) as Observable<boolean | UrlTree>,
    );

    expect(mockAuth.checkSession).toHaveBeenCalled();
  });
});