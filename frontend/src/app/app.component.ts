import { DOCUMENT } from '@angular/common';
import { Component, Injector, afterNextRender, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { AppHeaderComponent } from './shell/app-header.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, AppHeaderComponent],
  template: `
    <app-header />
    <main id="main-content">
      <router-outlet (activate)="focusHeading()" />
    </main>
  `,
  styles: `
    main {
      max-inline-size: 75rem;
      margin-inline: auto;
      padding: clamp(var(--space-6), 5vw, var(--space-12)) var(--space-4);
    }
  `,
})
export class AppComponent {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  constructor() {
    inject(AuthService).currentUser().pipe(takeUntilDestroyed()).subscribe({ error: () => {} });
  }

  protected focusHeading(): void {
    afterNextRender(() => {
      this.document.querySelector<HTMLElement>('#main-content h1')?.focus({ preventScroll: true });
    }, { injector: this.injector });
  }
}
