import { Component } from '@angular/core';

@Component({
  selector: 'app-seat-legend',
  template: `
    <ul aria-label="Estados de los asientos">
      @for (item of items; track item.state) {
        <li>
          <span class="seat-mark" [attr.data-state]="item.state" aria-hidden="true">
            {{ item.code }}<span class="seat-icon"></span>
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
    .seat-mark { inline-size: 2rem; block-size: 2.25rem; }
  `,
})
export class SeatLegendComponent {
  protected readonly items = [
    { state: 'available', code: '3A', label: 'Disponible' },
    { state: 'mine', code: '3B', label: 'Tu selección' },
    { state: 'locked', code: '3C', label: 'Bloqueado' },
    { state: 'occupied', code: '3D', label: 'Ocupado' },
  ];
}
