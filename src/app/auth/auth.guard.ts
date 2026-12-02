import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Route guard — verifies the HTTP-only session by calling GET /api/me.
 * If the session is missing/expired (401), redirects to /login.
 */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.checkSession().pipe(
    map(() => {
      if (!auth.isLoggedIn) {
        return router.parseUrl('/login');
      }
      return true;
    })
  );
};