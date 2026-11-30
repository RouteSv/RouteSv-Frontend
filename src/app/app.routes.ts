import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'auth/login',
  },
  {
    path: 'home',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/home/home-view.component').then((m) => m.HomeViewComponent),
  },
  {
    path: 'auth/login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'auth/register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'terms',
    data: { hideBottomNav: true },
    loadComponent: () =>
      import('./features/profile/terms/terms-view.component').then((m) => m.TermsViewComponent),
  },
  {
    path: 'map',
    loadComponent: () =>
      import('./features/map/map-view.component').then((m) => m.MapViewComponent),
  },
  {
    path: 'viaje',
    loadComponent: () =>
      import('./features/trip/trip-planner.component').then((m) => m.TripPlannerComponent),
  },
  {
    path: 'routes',
    loadComponent: () =>
      import('./features/routes/routes-view.component').then((m) => m.RoutesViewComponent),
  },
  {
    path: 'payment',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/payment/pagar-view/pagar-view.component').then(
        (m) => m.PagarViewComponent,
      ),
  },
  {
    path: 'pagar',
    redirectTo: 'payment',
    pathMatch: 'full',
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/profile-view.component').then((m) => m.ProfileViewComponent),
  },
  {
    path: 'profile/edit',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/edit/profile-edit.component').then((m) => m.ProfileEditComponent),
  },
  {
    path: 'profile/password',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/password/change-password.component').then(
        (m) => m.ChangePasswordComponent,
      ),
  },
  {
    path: 'profile/payment-methods',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/payment-methods/payment-methods.component').then(
        (m) => m.PaymentMethodsComponent,
      ),
  },
  {
    path: 'profile/help',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/help/help-view.component').then((m) => m.HelpViewComponent),
  },
  {
    path: 'profile/terms',
    canActivate: [authGuard],
    data: { hideBottomNav: true },
    loadComponent: () =>
      import('./features/profile/terms/terms-view.component').then((m) => m.TermsViewComponent),
  },
  {
    path: 'conductor',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/driver/driver-qr.component').then((m) => m.DriverQrComponent),
  },
  {
    path: '**',
    redirectTo: 'auth/login',
  },
];
