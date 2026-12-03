import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthError } from '../core/auth/auth-error';
import { safeReturnUrl } from '../core/auth/auth.guards';
import { AuthService } from '../core/auth/auth.service';
import { ErrorSummaryComponent } from '../shared/error-summary.component';

@Component({
  selector: 'app-login',
  imports: [ErrorSummaryComponent],
  template: `
    <section aria-labelledby="login-title">
      <h1 id="login-title" tabindex="-1">Iniciar sesión</h1>
      <form (submit)="submit($event, username.value, password.value)">
        <label for="username">Usuario</label>
        <input id="username" #username name="username" autocomplete="username" required spellcheck="false" autocapitalize="none" />
        <label for="password">Contraseña</label>
        <input id="password" #password name="password" type="password" autocomplete="current-password" required />
        @if (error(); as message) {
          <app-error-summary [message]="message" />
        }
        <button type="submit" [disabled]="pending()">{{ pending() ? 'Entrando…' : 'Entrar' }}</button>
      </form>
    </section>
  `,
  styles: `
    :host { display: block; }

    section {
      max-inline-size: 27rem;
      margin-inline: auto;
      padding: clamp(var(--space-4), 5vw, var(--space-8));
      background: var(--color-surface);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-card);
    }

    h1 {
      margin-block: 0 var(--space-6);
      letter-spacing: -0.025em;
    }

    form { display: grid; gap: var(--space-2); }
    label { font-weight: 600; }

    input {
      min-inline-size: 0;
      min-block-size: 44px;
      margin-block-end: var(--space-3);
      padding: var(--space-2) var(--space-3);
      color: var(--color-ink);
      background: var(--color-surface);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-control);
    }

    button {
      min-block-size: 44px;
      padding-inline: var(--space-4);
      color: var(--color-on-primary);
      background: var(--color-primary);
      border: var(--border-width) solid var(--color-primary);
      border-radius: var(--radius-control);
      font-weight: 650;
      cursor: pointer;
    }

    button:hover:not(:disabled) { background: var(--color-ink); }
    button:disabled { opacity: 0.75; cursor: wait; }

  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly pending = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async submit(event: Event, username: string, password: string): Promise<void> {
    event.preventDefault();
    if (this.pending()) return;
    this.pending.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.auth.login(username.trim(), password));
      await this.router.navigateByUrl(safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl')));
    } catch (error) {
      this.error.set(error instanceof AuthError ? error.message : 'No se pudo iniciar sesión. Intenta de nuevo.');
    } finally {
      this.pending.set(false);
    }
  }
}
