import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../auth/auth.service';
import { CredentialsApiService } from '../services/credentials-api.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [FormsModule, RouterModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  private credentialsApi = inject(CredentialsApiService);
  protected auth = inject(AuthService);

  readonly apiKey = signal('');
  readonly keyStatus = signal<'loading' | 'configured' | 'missing'>('loading');
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  readonly currentPassword = signal('');
  readonly newPassword = signal('');
  readonly confirmPassword = signal('');
  readonly changingPassword = signal(false);
  readonly passwordError = signal('');
  readonly passwordSuccess = signal('');

  constructor() {
    this.checkStatus();
  }

  private checkStatus(): void {
    this.credentialsApi.getOpenRouterStatus().subscribe({
      next: (status) => this.keyStatus.set(status.configured ? 'configured' : 'missing'),
      error: () => this.keyStatus.set('missing'),
    });
  }

  saveKey(): void {
    this.error.set('');
    this.success.set('');
    this.saving.set(true);

    this.credentialsApi.saveOpenRouterKey(this.apiKey()).subscribe({
      next: () => {
        this.keyStatus.set('configured');
        this.apiKey.set('');
        this.success.set('Klucz został zapisany.');
        this.saving.set(false);
      },
      error: (err) => {
        this.error.set(err instanceof Error ? err.message : 'Błąd zapisu klucza');
        this.saving.set(false);
      },
    });
  }

  deleteKey(): void {
    this.error.set('');
    this.success.set('');
    this.saving.set(true);

    this.credentialsApi.deleteOpenRouterKey().subscribe({
      next: () => {
        this.keyStatus.set('missing');
        this.success.set('Klucz został usunięty.');
        this.saving.set(false);
      },
      error: (err) => {
        this.error.set(err instanceof Error ? err.message : 'Błąd usuwania klucza');
        this.saving.set(false);
      },
    });
  }

  changePassword(): void {
    this.passwordError.set('');
    this.passwordSuccess.set('');

    if (this.newPassword() !== this.confirmPassword()) {
      this.passwordError.set('Hasła nie są zgodne');
      return;
    }

    if (this.newPassword().length < 6) {
      this.passwordError.set('Nowe hasło musi mieć co najmniej 6 znaków');
      return;
    }

    this.changingPassword.set(true);

    this.auth.changePassword(this.currentPassword(), this.newPassword()).subscribe({
      next: () => {
        this.passwordSuccess.set('Hasło zostało zmienione.');
        this.currentPassword.set('');
        this.newPassword.set('');
        this.confirmPassword.set('');
        this.changingPassword.set(false);
      },
      error: (err) => {
        if (err instanceof HttpErrorResponse && err.status === 401 && typeof err.error === 'object' && err.error !== null && 'error' in err.error) {
          this.passwordError.set(String((err.error as { error: string }).error));
        } else {
          this.passwordError.set(err instanceof Error ? err.message : 'Błąd zmiany hasła');
        }
        this.changingPassword.set(false);
      },
    });
  }
}