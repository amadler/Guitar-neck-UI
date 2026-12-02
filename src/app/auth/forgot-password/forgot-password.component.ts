import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [FormsModule, RouterModule],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss',
})
export class ForgotPasswordComponent {
  private auth = inject(AuthService);

  readonly email = signal('');
  readonly sent = signal(false);
  readonly error = signal('');
  readonly sending = signal(false);

  onSubmit(): void {
    this.error.set('');
    this.sending.set(true);

    this.auth.requestPasswordReset(this.email()).subscribe({
      next: () => {
        this.sent.set(true);
        this.sending.set(false);
      },
      error: (err) => {
        this.error.set(err instanceof Error ? err.message : 'Wystąpił błąd. Spróbuj ponownie.');
        this.sending.set(false);
      },
    });
  }
}