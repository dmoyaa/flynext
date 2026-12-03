import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { RealtimeService } from '../core/realtime/realtime.service';
import { ConnectionIndicatorComponent } from './connection-indicator.component';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, ConnectionIndicatorComponent],
  template: `
    <header>
      <div class="header-inner">
        <a class="brand" routerLink="/"><img src="assets/flynext-mark.svg" width="24" height="24" alt="" />FlyNext</a>
        <nav aria-label="Navegación principal">
          <a routerLink="/" routerLinkActive="current" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page">Buscar</a>
          @if (user()?.role === 'ADMIN') {
            <a routerLink="/admin" routerLinkActive="current" ariaCurrentWhenActive="page">Administración</a>
          }
        </nav>
        <app-connection-indicator />
        <div class="session">
          @if (user(); as profile) {
            <span class="identity">{{ profile.displayName }} ({{ profile.role === 'ADMIN' ? 'Administrador' : 'Cliente' }})</span>
            <button type="button" (click)="logout()">Salir</button>
          } @else {
            <a routerLink="/login" routerLinkActive="current" ariaCurrentWhenActive="page">Iniciar sesión</a>
          }
        </div>
      </div>
      @if (connection() === 'disconnected') {
        <p class="connection-warning">Sin conexión en tiempo real. Reintentando… Los datos visibles pueden estar desactualizados.</p>
      }
    </header>
  `,
  styles: `

    :host {
      display: block;
      position: sticky;
      inset-block-start: 0;
      z-index: 2;
    }
    header { background: var(--color-primary); color: var(--color-on-primary); }
    .header-inner {
      inline-size: min(var(--page-width), calc(100% - 2 * var(--page-gutter)));
      min-block-size: 67px;
      margin-inline: auto;
      padding-block: var(--space-2);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0 clamp(var(--space-3), 3vw, var(--space-8));
    }
    nav, .session {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0 var(--space-4);
      min-inline-size: 0;
    }
    app-connection-indicator { margin-inline-start: auto; }
    .identity { color: var(--color-on-dark-muted); overflow-wrap: anywhere; }
    a, button {
      display: inline-flex;
      align-items: center;
      min-block-size: 44px;
      color: inherit;
      font-size: .875rem;
      font-weight: 700;
      text-decoration: none;
    }
    a:hover, .current, button:hover { text-decoration: underline; }
    .brand {
      gap: var(--space-2);
      font-family: var(--font-display);
      font-size: 1.75rem;
      font-weight: 600;
    }
    button { padding-inline: 0; background: transparent; border: 0; cursor: pointer; }
    :focus-visible { outline-color: var(--color-accent); }
    .connection-warning {
      margin: 0;
      padding: var(--space-2) var(--space-4);
      color: var(--color-warn);
      background: var(--color-warn-bg);
      text-align: center;
    }
    @media (max-width: 46rem) {
      .header-inner, nav { gap: 0 var(--space-2); }
      nav a, .session a, .session button { font-size: .8125rem; }
      .brand { font-size: 1.625rem; }
      .session { flex-basis: 100%; justify-content: space-between; }
      .identity { font-size: var(--text-caption); }
    }
  `,
})
export class AppHeaderComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly user = this.auth.user;
  protected readonly connection = inject(RealtimeService).connection;

  protected logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/');
  }
}
