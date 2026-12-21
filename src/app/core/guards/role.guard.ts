import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/**
 * Guardia funcional para rutas exclusivas del Coordinador Logístico (HU-05: Reporte de Ventas).
 * Si un Operador Logístico intenta acceder, muestra aviso y redirige a Rastreo.
 */
export const coordinatorGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);

  if (authService.esCoordinador()) {
    return true;
  }

  toastService.mostrar(
    'Acceso restringido: el módulo de Reportes y Administración es exclusivo para Coordinadores Logísticos.',
    'warning'
  );
  return router.createUrlTree(['/tracking']);
};
