import type { Routes } from '@angular/router';
import { requireRole } from './core/auth/auth.guards';
import { LoginComponent } from './shell/login.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./features/search/search.component').then(module => module.SearchComponent) },
  { path: 'login', component: LoginComponent },
  {
    path: 'flights/:id/checkout',
    canActivate: [requireRole('CLIENT')],
    loadComponent: () => import('./features/checkout/checkout.component').then(module => module.CheckoutComponent),
  },
  {
    path: 'flights/:id/dashboard',
    canActivate: [requireRole('CLIENT', 'ADMIN')],
    loadComponent: () => import('./features/dashboard/dashboard.component').then(module => module.DashboardComponent),
  },
  {
    path: 'flights/:id',
    loadComponent: () => import('./features/flight/flight-detail.component').then(module => module.FlightDetailComponent),
  },
  {
    path: 'bookings/:code',
    canActivate: [requireRole('CLIENT')],
    loadComponent: () => import('./features/ticket/ticket.component').then(module => module.TicketComponent),
  },
  {
    path: 'admin',
    canActivate: [requireRole('ADMIN')],
    loadComponent: () => import('./features/admin/admin.component').then(module => module.AdminComponent),
  },
  { path: '**', redirectTo: '' },
];
