import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { countdownAnnouncement, formatRemaining, remainingSeconds } from './selection-countdown';

export interface SelectionTiming {
  expiresAt: string;
  serverTime: string;
}

@Component({
  selector: 'app-selection-countdown',
  template: `
    <p class="countdown" [class.urgent]="urgent()">
      @if (seconds() > 0) {
        @if (urgent()) {
          <span aria-hidden="true">⚠</span> Último minuto para confirmar:
        } @else {
          Tiempo para confirmar:
        }
        <strong role="timer" aria-live="off">{{ label() }}</strong>
      } @else {
        Expirando…
      }
    </p>
    <p class="sr-only" role="status">{{ announcement() }}</p>
  `,
  styles: `
    :host { display: block; }
    .countdown { margin-block: var(--space-2); font-variant-numeric: tabular-nums; }
    .countdown.urgent {
      background: var(--color-warn-bg);
      color: var(--color-warn);
      border-radius: var(--radius-control);
      padding: var(--space-1) var(--space-2);
      font-weight: 700;
    }
  `,
})
export class SelectionCountdownComponent {
  readonly timing = input.required<SelectionTiming>();
  private readonly now = signal(Date.now());
  /** El desfase se fija al llegar cada `serverTime`. */
  private readonly received = computed(() => ({ ...this.timing(), receivedAt: Date.now() }));
  protected readonly seconds = computed(() => {
    const { expiresAt, serverTime, receivedAt } = this.received();
    return remainingSeconds(expiresAt, serverTime, receivedAt, this.now());
  });
  protected readonly urgent = computed(() => this.seconds() > 0 && this.seconds() <= 60);
  protected readonly label = computed(() => formatRemaining(this.seconds()));
  protected readonly announcement = computed(() => countdownAnnouncement(this.seconds()));

  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
