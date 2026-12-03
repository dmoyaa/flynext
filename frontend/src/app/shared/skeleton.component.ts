import { Component, input } from '@angular/core';

@Component({
  selector: 'app-skeleton',
  template: `
    <div class="placeholder" aria-busy="true" [attr.aria-label]="label()">
      @if (variant() === 'seats') {
        <div class="seats" aria-hidden="true">
          @for (row of seatBlocks; track row) { <span></span> }
        </div>
      } @else {
        <div class="results" aria-hidden="true">
          @for (row of resultRows; track row) {
            <div class="row"><span></span><span></span><span></span></div>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .placeholder { padding: var(--space-3); }
    .results { display: grid; gap: var(--space-2); }
    .row {
      display: grid;
      grid-template-columns: 1fr 2fr 1fr;
      gap: var(--space-4);
      align-items: center;
      min-block-size: 3rem;
      padding: var(--space-2) var(--space-3);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-control);
    }
    .row span, .seats span { background: var(--color-locked); }
    .row span { block-size: .875rem; border-radius: var(--radius-control); }
    .seats { display: grid; grid-template-columns: repeat(6, minmax(0, 2rem)); gap: var(--space-2); }
    .seats span { aspect-ratio: 1; border-radius: var(--radius-seat); }
    .seats span:nth-child(6n + 3) { margin-inline-end: var(--space-1); }
  `,
})
export class SkeletonComponent {
  readonly variant = input<'results' | 'seats'>('results');
  readonly label = input('Cargando…');
  protected readonly resultRows = [0, 1, 2];
  protected readonly seatBlocks = Array.from({ length: 18 }, (_, index) => index);
}
