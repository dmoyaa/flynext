import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, inject, input, viewChild } from '@angular/core';

let nextDescriptionId = 0;

@Component({
  selector: 'app-confirm-dialog',
  template: `
    <dialog #dialog [attr.aria-label]="heading()" [attr.aria-describedby]="descriptionId"
      (cancel)="cancel($event)" (close)="settle()">
      <h2>{{ heading() }}</h2>
      <p [id]="descriptionId">{{ message() }}</p>
      <div class="actions">
        <button type="button" autofocus (click)="close(false)">{{ cancelLabel() }}</button>
        <button class="action-primary" [class.danger]="destructive()" type="button" (click)="close(true)">{{ confirmLabel() }}</button>
      </div>
    </dialog>
  `,
  styles: `
    dialog {
      max-inline-size: min(28rem, calc(100% - var(--space-8)));
      padding: var(--space-6);
      color: var(--color-ink);
      background: var(--color-surface);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-card);
    }
    dialog::backdrop { background: rgb(22 41 36 / 50%); }
    dialog[open] { animation: dialog-enter 180ms cubic-bezier(.2,.8,.2,1); }
    @keyframes dialog-enter { from { opacity: .85; transform: translateY(4px); } }
    h2 { margin: 0; }
    p { margin-block: var(--space-3) var(--space-6); }
    .actions { display: flex; flex-wrap: wrap; justify-content: end; gap: var(--space-2); }
    button:not(.action-primary) {
      min-block-size: 44px;
      padding-inline: var(--space-3);
      color: var(--color-ink);
      background: var(--color-surface);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-control);
      cursor: pointer;
    }
    .danger { color: var(--color-on-primary); background: var(--color-error); border-color: var(--color-error); }
    .danger:hover { background: var(--color-ink); border-color: var(--color-ink); }
  `,
})
export class ConfirmDialogComponent {
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('Confirmar');
  readonly cancelLabel = input('Cancelar');
  readonly destructive = input(false);
  protected readonly descriptionId = `flynext-dialog-description-${++nextDescriptionId}`;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly document = inject(DOCUMENT);
  private pending?: Promise<boolean>;
  private resolve?: (confirmed: boolean) => void;
  private opener?: HTMLElement;
  private confirmed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.finish(false));
  }

  open(): Promise<boolean> {
    if (this.pending) return this.pending;
    const previous = this.document.activeElement as HTMLElement | null;
    this.dialog().nativeElement.showModal();
    this.opener = previous ?? undefined;
    this.pending = new Promise(resolve => { this.resolve = resolve; });
    return this.pending;
  }

  protected close(confirmed: boolean): void {
    this.confirmed = confirmed;
    this.dialog().nativeElement.close();
  }

  protected cancel(event: Event): void {
    event.preventDefault();
    this.close(false);
  }

  protected settle(): void {
    this.finish(this.confirmed);
  }

  private finish(confirmed: boolean): void {
    const { opener, resolve } = this;
    this.pending = undefined;
    this.resolve = undefined;
    this.opener = undefined;
    this.confirmed = false;
    if (opener?.isConnected) opener.focus();
    resolve?.(confirmed);
  }
}
