import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

@Component({
  selector: 'app-pending-page',
  imports: [RouterLink],
  template: `
    <h1 tabindex="-1">{{ title() }}</h1>
    <p>Esta pantalla todavía no está disponible.</p>
    @if (title() !== 'Buscar vuelos') {
      <a routerLink="/">Volver a la búsqueda</a>
    }
  `,
  styles: `
    h1 { margin-block: 0 var(--space-3); }
    p { color: var(--color-muted); }
  `,
})
export class PendingPageComponent {
  protected readonly title = toSignal(inject(ActivatedRoute).data.pipe(map(data => data['heading'] as string)));
}
