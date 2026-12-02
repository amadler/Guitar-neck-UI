import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../auth.service';

type ResetState = 'form' | 'expired';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [FormsModule, RouterModule],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.scss',
})
export class ResetPasswordComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);

  readonly state = signal<ResetState>('form');
  readonly password = signal('');
  readonly confirmPassword = signal('');
  readonly error = signal('');
  readonly sending = signal(false);

  private token = '';

  constructor() {
    const token = this.route.snapshot.queryParamMap.get('token') ?? '';
    this.token = token;
    this.state.set(token ? 'form' : 'expired');
  }

  onSubmit(): void {
    this.error.set('');

    if (this.password() !== this.confirmPassword()) {
      this.error.set('Hasła nie są zgodne');
      return;
    }

    if (this.password().length < 6) {
      this.error.set('Hasło musi mieć co najmniej 6 znaków');
      return;
    }

    this.sending.set(true);

    this.auth.resetPassword(this.token, this.password()).subscribe({
      next: () => {
        this.router.navigate(['/login'], { queryParams: { passwordChanged: '1' } });
      },
      error: (err) => {
        if (err instanceof HttpErrorResponse && err.status === 400) {
          this.state.set('expired');
        } else {
          this.error.set(err instanceof Error ? err.message : 'Wystąpił błąd. Spróbuj ponownie.');
        }
        this.sending.set(false);
      },
    });
  }

  goToForgotPassword(): void {
    this.router.navigate(['/forgot-password']);
  }
}