import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_ENDPOINTS } from '../constants/api.constants';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/**
 * Interceptor global de errores HTTP.
 * Ante 401 fuera del login, cierra la sesión expirada, notifica al operador y redirige conservando returnUrl.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const esLogin = req.url.endsWith(API_ENDPOINTS.authLogin);

        if (error.status === 401 && !esLogin) {
          toastService.mostrar('Tu sesión expiró o no es válida. Inicia sesión nuevamente.', 'warning');
          authService.logout(true, router.url);
        } else if (error.status === 403) {
          toastService.mostrar(
            'No tienes permisos para acceder a este recurso con tu rol actual.',
            'warning'
          );
          if (router.url.startsWith('/reports') || router.url.startsWith('/admin')) {
            void router.navigate(['/tracking']);
          }
        } else if (error.status === 429) {
          toastService.mostrar('Demasiados intentos seguidos. Espera un momento antes de reintentar.', 'warning');
        }
      }

      return throwError(() => error);
    })
  );
};
