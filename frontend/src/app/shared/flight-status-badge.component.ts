import { Component, computed, input } from '@angular/core';

type FlightStatus = 'SCHEDULED' | 'DELAYED' | 'CANCELLED';
type DisplayStatus = FlightStatus | 'SOLD_OUT';

const labels: Record<DisplayStatus, string> = {
  SCHEDULED: 'Programado',
  DELAYED: 'Retrasado',
  CANCELLED: 'Cancelado',
  SOLD_OUT: 'Agotado',
};

export function flightDisplayStatus(status: FlightStatus, soldOut: boolean): DisplayStatus {
  if (status === 'CANCELLED') return status;
  return soldOut ? 'SOLD_OUT' : status;
}

@Component({
  selector: 'app-flight-status-badge',
  template: `
    <span class="badge" [attr.data-status]="displayStatus()">
      <span class="icon" aria-hidden="true"></span>{{ label() }}
    </span>
  `,
  styles: `
    .badge {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-1) var(--space-2);
      border-radius: var(--radius-control);
      font-size: var(--text-caption);
      font-weight: 650;
    }

    [data-status="SCHEDULED"] { color: var(--scheduled-badge-color, var(--color-ok)); background: var(--scheduled-badge-bg, var(--color-ok-bg)); }
    [data-status="DELAYED"] { color: var(--color-warn); background: var(--color-warn-bg); }
    [data-status="CANCELLED"] { color: var(--color-error); background: var(--color-error-bg); }
    [data-status="SOLD_OUT"] { color: var(--color-occupied); background: var(--color-locked); }

    .icon { display: inline-block; position: relative; inline-size: .75rem; block-size: .75rem; }
    [data-status="SCHEDULED"] .icon::after {
      content: ''; position: absolute; inset: 0 20% 15% 35%;
      border: solid currentColor; border-width: 0 2px 2px 0; transform: rotate(45deg);
    }
    [data-status="DELAYED"] .icon { border: 1px solid currentColor; border-radius: 50%; }
    [data-status="DELAYED"] .icon::after {
      content: ''; position: absolute; inset: 15% 20% 45% 45%; border: solid currentColor; border-width: 0 0 1px 1px;
    }
    [data-status="CANCELLED"] .icon::before, [data-status="CANCELLED"] .icon::after {
      content: ''; position: absolute; inset: 45% 0; background: currentColor; transform: rotate(45deg);
    }
    [data-status="CANCELLED"] .icon::after { transform: rotate(-45deg); }
    [data-status="SOLD_OUT"] .icon { background: currentColor; }
  `,
})
export class FlightStatusBadgeComponent {
  readonly status = input.required<FlightStatus>();
  readonly soldOut = input(false);
  protected readonly displayStatus = computed(() => flightDisplayStatus(this.status(), this.soldOut()));
  protected readonly label = computed(() => labels[this.displayStatus()]);
}
