import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
})
export class RegisterComponent {
  private router = inject(Router);
  protected auth = inject(AuthService);

  readonly email = signal('');
  readonly password = signal('');
  readonly confirmPassword = signal('');
  readonly error = signal('');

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

    this.auth.register(this.email(), this.password()).subscribe({
      next: () => {
        this.router.navigate(['/app']);
      },
      error: (err) => {
        this.error.set(err instanceof Error ? err.message : 'Błąd rejestracji');
      },
    });
  }
}