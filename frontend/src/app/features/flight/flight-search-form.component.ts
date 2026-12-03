import { Component, ElementRef, output, viewChild } from '@angular/core';
import { defaultFlightQuery } from './flight-list.service';
import type { FlightQuery } from './flight-data';

@Component({
  selector: 'app-flight-search-form',
  template: `
    <form (submit)="submit($event, origin.value, destination.value, date.value)">
      <div class="field">
        <label for="flight-origin">Origen</label>
        <select #origin id="flight-origin" required>
          @for (city of cities; track city.code) {
            <option [value]="city.code" [selected]="city.code === initial.origin">{{ city.name }} ({{ city.code }})</option>
          }
        </select>
      </div>
      <div class="field">
        <label for="flight-destination">Destino</label>
        <select #destination id="flight-destination" required>
          @for (city of cities; track city.code) {
            <option [value]="city.code" [selected]="city.code === initial.destination">{{ city.name }} ({{ city.code }})</option>
          }
        </select>
      </div>
      <div class="field date-field">
        <label for="flight-date">Fecha de salida</label>
        <input #date id="flight-date" type="date" [value]="initial.date" required />
      </div>
      <button class="action-primary" type="submit">Buscar</button>
    </form>
  `,
  styles: `

    form {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(5.5rem, auto);
      align-items: end;
      gap: var(--space-3);
      background: var(--color-surface);
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-card);
      padding: var(--space-4);
    }
    .field { display: grid; gap: var(--space-1); min-inline-size: 0; }
    label { font-size: var(--text-caption); font-weight: 700; }
    select, input {
      inline-size: 100%;
      min-inline-size: 0;
      min-block-size: 46px;
      border: var(--border-width) solid var(--color-border);
      border-radius: var(--radius-control);
      padding: var(--space-2);
      color: var(--color-ink);
      background: var(--color-surface);
    }
    @media (max-width: 40rem) {
      form { grid-template-columns: repeat(2, minmax(0, 1fr)); padding: var(--space-3); }
      .date-field, button { grid-column: 1 / -1; }
    }
  `,
})
export class FlightSearchFormComponent {
  readonly search = output<FlightQuery>();
  private readonly dateInput = viewChild.required<ElementRef<HTMLInputElement>>('date');
  protected readonly initial = defaultFlightQuery();
  protected readonly cities = [
    { code: 'BOG', name: 'Bogotá' },
    { code: 'MDE', name: 'Medellín' },
    { code: 'CTG', name: 'Cartagena' },
    { code: 'CLO', name: 'Cali' },
  ];

  focusDate(): void { this.dateInput().nativeElement.focus(); }

  protected submit(event: Event, origin: string, destination: string, date: string): void {
    event.preventDefault();
    this.search.emit({ origin, destination, date });
  }
}
