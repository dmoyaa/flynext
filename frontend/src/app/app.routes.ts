import type { Routes } from '@angular/router';
import { requireRole } from './core/auth/auth.guards';
import { LoginComponent } from './shell/login.component';
import { PendingPageComponent } from './shell/pending-page.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: PendingPageComponent, data: { heading: 'Buscar vuelos' } },
  { path: 'login', component: LoginComponent },
  {
    path: 'flights/:id/checkout', component: PendingPageComponent,
    canActivate: [requireRole('CLIENT')], data: { heading: 'Pasajeros y pago' },
  },
  {
    path: 'flights/:id/dashboard', component: PendingPageComponent,
    canActivate: [requireRole('CLIENT', 'ADMIN')], data: { heading: 'Ocupación del vuelo' },
  },
  {
    path: 'flights/:id',
    loadComponent: () => import('./features/flight/flight-detail.component').then(module => module.FlightDetailComponent),
  },
  {
    path: 'bookings/:code', component: PendingPageComponent,
    canActivate: [requireRole('CLIENT')], data: { heading: 'Boleto' },
  },
  {
    path: 'admin', component: PendingPageComponent,
    canActivate: [requireRole('ADMIN')], data: { heading: 'Administración de vuelos' },
  },
  { path: '**', redirectTo: '' },
];
