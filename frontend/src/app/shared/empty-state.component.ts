import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  template: `
    <div class="empty">
      <p>{{ message() }}</p>
      @if (actionLabel(); as label) {
        <button type="button" (click)="action.emit()">{{ label }}</button>
      }
    </div>
  `,
  styles: `
    .empty {
      padding: var(--space-4);
      color: var(--color-muted);
      background: var(--color-surface);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-card);
    }
    p { margin: 0; max-inline-size: 65ch; }
    button {
      margin-block-start: var(--space-3);
      min-block-size: 44px;
      padding-inline: var(--space-3);
      color: var(--color-primary);
      background: var(--color-surface);
      border: var(--border-width) solid var(--color-primary);
      border-radius: var(--radius-control);
      cursor: pointer;
    }
  `,
})
export class EmptyStateComponent {
  readonly message = input.required<string>();
  readonly actionLabel = input<string>();
  readonly action = output<void>();
}
