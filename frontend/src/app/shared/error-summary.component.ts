import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-summary',
  template: `
    <div class="summary">
      <p role="alert">{{ message() }}</p>
      <ng-content />
      @if (retryable()) {
        <button type="button" (click)="retry.emit()">Reintentar</button>
      }
    </div>
  `,
  styles: `
    .summary {
      padding: var(--space-2) var(--space-3);
      border: var(--border-width) solid var(--color-error);
      border-radius: var(--radius-control);
      color: var(--color-error);
      background: var(--color-error-bg);
    }
    p { margin: 0; }
    button {
      margin-block-start: var(--space-2);
      min-block-size: 44px;
      padding-inline: var(--space-3);
      color: inherit;
      background: var(--color-surface);
      border: var(--border-width) solid currentColor;
      border-radius: var(--radius-control);
      cursor: pointer;
    }
  `,
})
export class ErrorSummaryComponent {
  readonly message = input('No pudimos completar la acción. Inténtalo de nuevo.');
  readonly retryable = input(false);
  readonly retry = output<void>();
}
