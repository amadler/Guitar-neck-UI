import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  protected auth = inject(AuthService);

  readonly email = signal('');
  readonly password = signal('');
  readonly error = signal('');
  readonly info = signal('');

  constructor() {
    if (this.route.snapshot.queryParamMap.get('passwordChanged') === '1') {
      this.info.set('Hasło zostało zmienione. Zaloguj się nowym hasłem.');
    }
  }

  onSubmit(): void {
    this.error.set('');

    this.auth.login(this.email(), this.password()).subscribe({
      next: () => {
        this.router.navigate(['/app']);
      },
      error: (err) => {
        this.error.set(err instanceof Error ? err.message : 'Błąd logowania');
      },
    });
  }
}