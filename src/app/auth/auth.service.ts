import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap, finalize, map } from 'rxjs';
import { AuthApiService } from '../services/auth-api.service';

export interface User {
  id: string;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(AuthApiService);
  private router = inject(Router);

  readonly user = signal<User | null>(null);
  readonly loading = signal(false);

  get isLoggedIn(): boolean {
    return this.user() !== null;
  }

  checkSession(): Observable<User | null> {
    return this.api.getMe().pipe(
      map(res => res?.user ?? null),
      tap(user => this.user.set(user))
    );
  }

  register(email: string, password: string): Observable<void> {
    this.loading.set(true);
    return this.api.register(email, password).pipe(
      tap(res => this.user.set(res.user)),
      finalize(() => this.loading.set(false)),
      map(() => void 0)
    );
  }

  login(email: string, password: string): Observable<void> {
    this.loading.set(true);
    return this.api.login(email, password).pipe(
      tap(res => this.user.set(res.user)),
      finalize(() => this.loading.set(false)),
      map(() => void 0)
    );
  }

  logout(): Observable<void> {
    return this.api.logout().pipe(
      tap(() => {
        this.user.set(null);
        this.router.navigate(['/']);
      })
    );
  }

  /** Change the logged-in user's password. Throws with backend error message on failure. */
  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.api.changePassword(currentPassword, newPassword).pipe(map(() => void 0));
  }

  /** Request a password reset email. Always succeeds to prevent email enumeration. */
  requestPasswordReset(email: string): Observable<void> {
    return this.api.requestPasswordReset(email).pipe(map(() => void 0));
  }

  /** Set a new password using a one-time reset token. No session is created. */
  resetPassword(token: string, newPassword: string): Observable<void> {
    return this.api.resetPassword(token, newPassword).pipe(map(() => void 0));
  }
}