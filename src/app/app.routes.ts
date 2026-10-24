import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home-view.component').then((m) => m.HomeViewComponent),
  },
  {
    path: 'map',
    loadComponent: () =>
      import('./features/map/map-view.component').then((m) => m.MapViewComponent),
  },
  {
    path: 'routes',
    loadComponent: () =>
      import('./features/routes/routes-view.component').then((m) => m.RoutesViewComponent),
  },
  {
    path: 'payment',
    loadComponent: () =>
      import('./features/payment/payment-view.component').then((m) => m.PaymentViewComponent),
  },
  {
    path: 'pagar',
    redirectTo: 'payment',
    pathMatch: 'full',
  },
  {
    path: 'profile',
    loadComponent: () =>
      import('./features/profile/profile-view.component').then((m) => m.ProfileViewComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
