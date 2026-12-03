import { Component, effect, input, signal } from '@angular/core';

@Component({
  selector: 'app-toast',
  template: `
    <div role="status" aria-live="polite" aria-atomic="true">
      @if (visible(); as text) { <p class="toast">{{ text }}</p> }
    </div>
  `,
  styles: `
    .toast {
      position: fixed;
      z-index: 2;
      inset-block-end: var(--space-4);
      inset-inline-end: var(--space-4);
      inline-size: max-content;
      max-inline-size: calc(100% - 2 * var(--space-4));
      margin: 0;
      padding: var(--space-2) var(--space-3);
      color: var(--color-ok);
      background: var(--color-ok-bg);
      border: var(--border-width) solid var(--color-ok);
      border-radius: var(--radius-control);
      overflow-wrap: anywhere;
    }
  `,
})
export class ToastComponent {
  readonly message = input<string | null>(null);
  readonly durationMs = input(3000);
  protected readonly visible = signal<string | null>(null);

  constructor() {
    effect(cleanup => {
      const message = this.message();
      this.visible.set(message);
      if (message) {
        const timer = setTimeout(() => this.visible.set(null), this.durationMs());
        cleanup(() => clearTimeout(timer));
      }
    });
  }
}
