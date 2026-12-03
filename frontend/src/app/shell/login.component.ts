import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthError } from '../core/auth/auth-error';
import { safeReturnUrl } from '../core/auth/auth.guards';
import { AuthService } from '../core/auth/auth.service';
import { ErrorSummaryComponent } from '../shared/error-summary.component';

@Component({
  selector: 'app-login',
  imports: [ErrorSummaryComponent, RouterLink],
  template: `
    <section class="login-layout" aria-labelledby="login-title">
      <div class="login-content">
        <h1 id="login-title" tabindex="-1">Iniciar sesión</h1>
        <form (submit)="submit($event, username.value, password.value)">
          <label for="username">Usuario</label>
          <input id="username" #username name="username" autocomplete="username" required spellcheck="false" autocapitalize="none" />
          <label for="password">Contraseña</label>
          <input id="password" #password name="password" type="password" autocomplete="current-password" required />
          @if (error(); as message) {
            <app-error-summary [message]="message" />
          }
          <button class="action-primary" type="submit" [disabled]="pending()">{{ pending() ? 'Entrando…' : 'Entrar' }}</button>
        </form>
        <a class="search-link" routerLink="/">Volver a la búsqueda</a>
      </div>
      <div class="login-photo" aria-hidden="true"></div>
    </section>
  `,
  styles: `

    .login-layout {
      display: grid;
      align-items: start;
      gap: clamp(var(--space-6), 6vw, 5rem);
    }
    .login-content { max-inline-size: 30rem; inline-size: 100%; }
    h1 { margin: 0 0 var(--space-6); }
    form { display: grid; gap: var(--space-2); }
    label { font-weight: 700; }
    input {
      min-inline-size: 0;
      min-block-size: 46px;
      margin-block-end: var(--space-3);
      padding: var(--space-2) var(--space-3);
      color: var(--color-ink);
      background: var(--color-surface);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-control);
    }
    .search-link { display: inline-flex; align-items: center; min-block-size: 44px; margin-block-start: var(--space-4); }
    .login-photo { display: none; }
    @media (min-width: 48rem) {
      .login-layout { grid-template-columns: minmax(0, 4fr) minmax(0, 5fr); }
      .login-content { padding-block: var(--space-6); }
      .login-photo {
        display: block;
        min-block-size: 30rem;
        border-radius: 10px;
        background: var(--color-deep) var(--window-photo) center / cover no-repeat;
      }
    }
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
