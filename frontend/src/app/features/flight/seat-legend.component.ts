import { Component } from '@angular/core';

@Component({
  selector: 'app-seat-legend',
  template: `
    <ul aria-label="Estados de los asientos">
      @for (item of items; track item.state) {
        <li>
          <span class="seat-mark" [attr.data-state]="item.state" aria-hidden="true">
            <span class="seat-icon"></span>
          </span>
          {{ item.label }}
        </li>
      }
    </ul>
  `,
  styleUrl: './seat-state.css',
  styles: `
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2) var(--space-4);
      list-style: none;
      padding: 0;
      margin: 0;
      font-size: var(--text-caption);
    }
    li { display: flex; align-items: center; gap: var(--space-2); }
    .seat-mark { inline-size: 1.125rem; block-size: 1.125rem; }
    @media (max-width: 35rem) {
      ul { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
  `,
})
export class SeatLegendComponent {
  protected readonly items = [
    { state: 'available', label: 'Disponible' },
    { state: 'mine', label: 'Tu selección' },
    { state: 'locked', label: 'Bloqueado por otro' },
    { state: 'occupied', label: 'Ocupado' },
  ];
}
