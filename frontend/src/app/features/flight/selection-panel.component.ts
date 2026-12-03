import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { cop } from './flight-data';
import type { Seat } from './flight-data';
import { SelectionCountdownComponent } from './selection-countdown.component';
import type { SelectionTiming } from './selection-countdown.component';

@Component({
  selector: 'app-selection-panel',
  imports: [RouterLink, SelectionCountdownComponent],
  template: `
    <aside aria-labelledby="selection-title">
      <h2 id="selection-title">Tu selección</h2>
      @if (seats().length) {
        <ul>
          @for (seat of seats(); track seat.id) {
            <li>
              <code>{{ seat.seatCode }}</code>
              <button type="button" [disabled]="disabled()" (click)="remove.emit(seat)"
                [attr.aria-label]="'Quitar asiento ' + seat.seatCode">Quitar</button>
            </li>
          }
        </ul>
        <p class="total">Total <strong>{{ total() }}</strong></p>
        @if (timing(); as current) {
          <app-selection-countdown [timing]="current" />
        } @else {
          <p class="note">Se libera si no confirmas a tiempo.</p>
        }
        <div class="actions">
          @if (!disabled()) {
            <a class="action-primary" [routerLink]="['/flights', flightId(), 'checkout']">Continuar al pago</a>
          } @else {
            <button class="action-primary" type="button" disabled>Continuar al pago</button>
          }
          <button type="button" [disabled]="disabled()" (click)="releaseAll.emit()">Liberar todo</button>
        </div>
      } @else {
        <p class="note">Elige asientos disponibles en el mapa para iniciar tu selección.</p>
      }
    </aside>
  `,
  styles: `
    aside {
      background: var(--color-surface);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-card);
      padding: var(--space-4);
    }
    h2 { margin: 0 0 var(--space-3); }
    ul { margin: 0; padding: 0; list-style: none; }
    li, .total { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); }
    li { border-block-end: var(--border-width) solid var(--color-locked); }
    code, .total { font-variant-numeric: tabular-nums; }
    .note { color: var(--color-muted); margin-block: var(--space-2); }
    .actions { display: grid; gap: var(--space-2); margin-block-start: var(--space-4); }
    button:not(.action-primary) {
      min-block-size: 44px;
      padding: var(--space-2) 0;
      border: 0;
      background: transparent;
      color: var(--color-ok);
      font-weight: 700;
      text-decoration: underline;
      text-underline-offset: .15em;
      cursor: pointer;
    }
    button:not(.action-primary):disabled { color: var(--color-muted); cursor: default; }
    .actions > button:not(.action-primary) { justify-self: start; }
  `,
})
export class SelectionPanelComponent {
  readonly flightId = input.required<string>();
  readonly fare = input.required<number>();
  readonly seats = input.required<Seat[]>();
  readonly disabled = input(false);
  readonly timing = input<SelectionTiming | null>(null);
  readonly remove = output<Seat>();
  readonly releaseAll = output<void>();
  protected readonly total = computed(() => cop.format(this.fare() * this.seats().length));
}
