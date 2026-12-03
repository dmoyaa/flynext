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
        <a class="brand" routerLink="/">FlyNext</a>
        <nav aria-label="Navegación principal">
          <a routerLink="/" routerLinkActive="current" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page">Buscar</a>
          @if (user()?.role === 'ADMIN') {
            <a routerLink="/admin" routerLinkActive="current" ariaCurrentWhenActive="page">Administración</a>
          }
        </nav>
        <div class="session">
          @if (user(); as profile) {
            <span class="identity">{{ profile.displayName }} ({{ profile.role === 'ADMIN' ? 'Administrador' : 'Cliente' }})</span>
            <button type="button" (click)="logout()">Salir</button>
          } @else {
            <a routerLink="/login" routerLinkActive="current" ariaCurrentWhenActive="page">Iniciar sesión</a>
          }
        </div>
        <app-connection-indicator />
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
      z-index: 1;
    }

    header {
      background: var(--color-surface);
      border-block-end: var(--border-width) solid var(--color-border);
    }

    .header-inner {
      max-inline-size: 75rem;
      min-block-size: 4rem;
      margin-inline: auto;
      padding: var(--space-2) var(--space-4);
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      column-gap: var(--space-6);
      row-gap: 0;
    }

    nav, .session {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-2) var(--space-4);
    }

    .session { margin-inline-start: auto; }
    .identity { color: var(--color-muted); overflow-wrap: anywhere; }

    a, button {
      display: inline-flex;
      align-items: center;
      min-block-size: 44px;
    }

    a { text-decoration: none; }
    a:hover, .current { text-decoration: underline; }

    .brand {
      color: var(--color-ink);
      font-size: var(--text-h3);
      font-weight: 750;
      letter-spacing: -0.025em;
    }

    button {
      padding-inline: var(--space-3);
      color: var(--color-primary);
      background: var(--color-surface);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-control);
      cursor: pointer;
    }

    button:hover { background: var(--color-bg); }

    .connection-warning {
      margin: 0;
      padding: var(--space-2) var(--space-4);
      color: var(--color-warn);
      background: var(--color-warn-bg);
      text-align: center;
    }

    @media (max-width: 40rem) {
      .header-inner { column-gap: var(--space-4); }
      .session { margin-inline-start: 0; }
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
