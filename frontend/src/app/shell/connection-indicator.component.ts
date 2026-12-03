import { Component, computed, inject } from '@angular/core';
import { RealtimeService } from '../core/realtime/realtime.service';
import { ToastComponent } from '../shared/toast.component';

@Component({
  selector: 'app-connection-indicator',
  imports: [ToastComponent],
  template: `
    <span class="connection" [class.is-live]="live()" role="status" aria-live="polite" aria-atomic="true">
      <span class="dot" aria-hidden="true"></span>
      {{ label() }}
    </span>
    <app-toast [message]="recoveryMessage()" />
  `,
  styles: `
    .connection {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: .25rem .625rem;
      border-radius: var(--radius-control);
      background: var(--color-warn-bg);
      color: var(--color-warn);
      font-size: .75rem;
      font-weight: 700;
      white-space: nowrap;
    }

    .dot {
      inline-size: 0.625rem;
      block-size: 0.625rem;
      border: 2px solid currentColor;
      border-radius: 50%;
    }

    .is-live { background: var(--color-accent); color: var(--color-primary); }
    .is-live .dot { background: currentColor; }
  `,
})
export class ConnectionIndicatorComponent {
  private readonly state = inject(RealtimeService).connection;
  protected readonly recoveryMessage = computed(() => this.state() === 'reconnected' ? 'Reconectado' : null);

  protected readonly live = computed(() => this.state() === 'connected' || this.state() === 'reconnected');
  protected readonly label = computed(() => {
    switch (this.state()) {
      case 'connecting': return 'Conectando…';
      case 'disconnected': return 'Sin conexión';
      case 'reconnected':
      case 'connected': return 'En vivo';
    }
  });

}
