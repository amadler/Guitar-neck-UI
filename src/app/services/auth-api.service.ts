import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Observable, catchError, of } from 'rxjs';

export interface UserResponse {
  user: { id: string; email: string };
}

export interface OkResponse {
  ok: true;
}

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  register(email: string, password: string): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.baseUrl}/api/auth/register`, { email, password });
  }

  login(email: string, password: string): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.baseUrl}/api/auth/login`, { email, password });
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/api/auth/logout`, {});
  }

  getMe(): Observable<UserResponse | null> {
    return this.http.get<UserResponse>(`${this.baseUrl}/api/me`).pipe(
      catchError(() => of(null))
    );
  }

  /** Change the logged-in user's password. Requires session. */
  changePassword(currentPassword: string, newPassword: string): Observable<OkResponse> {
    return this.http.put<OkResponse>(`${this.baseUrl}/api/auth/password`, { currentPassword, newPassword });
  }

  /** Send a password-reset link. Public — always succeeds (no email enumeration). */
  requestPasswordReset(email: string): Observable<OkResponse> {
    return this.http.post<OkResponse>(`${this.baseUrl}/api/auth/forgot-password`, { email });
  }

  /** Set a new password with a one-time reset token. Public. */
  resetPassword(token: string, newPassword: string): Observable<OkResponse> {
    return this.http.post<OkResponse>(`${this.baseUrl}/api/auth/reset-password`, { token, newPassword });
  }
}