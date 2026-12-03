import { Component, ElementRef, computed, input, output, signal, viewChildren } from '@angular/core';
import { moveSeatFocus, seatState } from './flight-data';
import type { Seat } from './flight-data';

@Component({
  selector: 'app-seat-map',
  template: `
    <div class="grid" role="grid" [attr.aria-label]="'Mapa de asientos ' + flightNumber()"
      [style.--right-columns]="letters().length - 3">
      <div class="row columns" role="row">
        @for (letter of letters(); track letter; let index = $index) {
          <span role="columnheader" [style.grid-column]="gridColumn(index)">{{ letter }}</span>
        }
      </div>
      @for (row of rows(); track row[0].row) {
        <div class="row" role="row">
          <span role="rowheader" class="row-number">{{ row[0].row }}</span>
          @for (seat of row; track seat.id) {
            <div role="gridcell" [style.grid-column]="gridColumn(letters().indexOf(seat.letter))">
              <button #seatButton type="button" class="seat-mark" [attr.data-seat-id]="seat.id"
                [attr.data-state]="state(seat)" [attr.tabindex]="tabSeat() === seat.id ? 0 : -1"
                [attr.aria-label]="label(seat)" [attr.aria-disabled]="blocked(seat)"
                [attr.aria-busy]="pendingSeat() === seat.id ? 'true' : null"
                (focus)="focused.set(seat.id)" (keydown)="move($event, seat)" (click)="activate(seat)">
                <span aria-hidden="true">{{ seat.seatCode }}</span>
                @if (pendingSeat() === seat.id) {
                  <span class="loading" aria-hidden="true"></span>
                } @else {
                  <span class="seat-icon" aria-hidden="true"></span>
                }
              </button>
            </div>
          }
        </div>
      }
    </div>
  `,
  styleUrl: './seat-state.css',
  styles: `
    .grid {
      display: grid;
      gap: var(--space-2);
      max-inline-size: 25rem;
      margin-inline: auto;
      font-variant-numeric: tabular-nums;
    }
    .row {
      display: grid;
      grid-template-columns: 1.25rem repeat(3, minmax(2rem, 1fr)) .5rem repeat(var(--right-columns), minmax(2rem, 1fr));
      gap: var(--space-1);
      align-items: center;
    }
    .columns, .row-number {
      color: var(--color-muted);
      font-family: var(--font-mono);
      font-size: var(--text-caption);
      text-align: center;
    }
    button {
      inline-size: 100%;
      min-block-size: 2.75rem;
      padding: 0;
      cursor: pointer;
      transition: background-color var(--seat-transition-duration), color var(--seat-transition-duration);
      scroll-margin-block-start: 9rem;
    }
    button[aria-disabled='true'] { cursor: default; }
    button:not([aria-disabled='true']):hover { border-color: var(--color-primary); }
    .loading {
      inline-size: 0.625rem;
      block-size: 0.625rem;
      border: 1px solid currentColor;
      border-inline-end-color: transparent;
      border-radius: 50%;
      animation: rotate .65s linear infinite;
    }
    @keyframes rotate { to { transform: rotate(360deg); } }
  `,
})
export class SeatMapComponent {
  readonly flightNumber = input.required<string>();
  readonly letters = input.required<string[]>();
  readonly seats = input.required<Seat[]>();
  readonly disabled = input(false);
  readonly pendingSeat = input<string | null>(null);
  readonly seatActivated = output<Seat>();

  protected readonly focused = signal<string | null>(null);
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('seatButton');
  protected readonly state = seatState;
  protected readonly rows = computed(() => {
    const groups = new Map<number, Seat[]>();
    for (const seat of this.seats()) {
      const row = groups.get(seat.row) ?? [];
      row.push(seat);
      groups.set(seat.row, row);
    }
    return [...groups.values()];
  });
  protected readonly tabSeat = computed(() => {
    const focused = this.focused();
    return this.seats().some(seat => seat.id === focused) ? focused : this.seats()[0]?.id;
  });

  protected gridColumn(index: number): number { return index + (index < 3 ? 2 : 3); }

  protected blocked(seat: Seat): boolean {
    return this.disabled() || this.pendingSeat() !== null || (seat.status !== 'AVAILABLE' && !seat.mine);
  }

  protected label(seat: Seat): string {
    const labels = {
      available: 'disponible',
      mine: this.blocked(seat) ? 'en tu selección' : 'en tu selección. Pulsa para quitar',
      locked: 'bloqueado por otro cliente',
      occupied: 'ocupado',
    };
    return `Asiento ${seat.seatCode}, ${labels[this.state(seat)]}`;
  }

  protected activate(seat: Seat): void {
    if (!this.blocked(seat)) this.seatActivated.emit(seat);
  }

  protected move(event: KeyboardEvent, seat: Seat): void {
    const next = moveSeatFocus(this.rows(), seat, event.key);
    if (!next) return;
    event.preventDefault();
    this.buttons().find(button => button.nativeElement.dataset['seatId'] === next.id)?.nativeElement.focus();
  }
}
