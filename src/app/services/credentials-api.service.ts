import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';

export interface CredentialsStatus {
  configured: boolean;
}

@Injectable({ providedIn: 'root' })
export class CredentialsApiService {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  saveOpenRouterKey(apiKey: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/api/credentials/openrouter`, { apiKey });
  }

  getOpenRouterStatus(): Observable<CredentialsStatus> {
    return this.http.get<CredentialsStatus>(`${this.baseUrl}/api/credentials/openrouter/status`);
  }

  deleteOpenRouterKey(): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/credentials/openrouter`);
  }
}