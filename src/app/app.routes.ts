import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

/**
 * Rutas principales con carga perezosa (lazy loadComponent) y protección por Guards funcionales.
 */
export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./domains/auth/presentation/login/login.page').then((m) => m.LoginPage)
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./shared/ui/app-shell/app-shell.component').then((m) => m.AppShellComponent),
    children: [
      {
        path: 'tracking',
        loadComponent: () =>
          import('./domains/shipments/presentation/pages/tracking/tracking.page').then(
            (m) => m.TrackingPage
          )
      },
      {
        path: 'shipments',
        loadComponent: () =>
          import('./domains/shipments/presentation/pages/shipments-placeholder.page').then(
            (m) => m.ShipmentsPlaceholderPage
          )
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./domains/reports/presentation/pages/reports-placeholder.page').then(
            (m) => m.ReportsPlaceholderPage
          )
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'tracking'
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
