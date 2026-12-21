import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

/**
 * Interceptor funcional que adjunta el header Authorization: Bearer <token>
 * únicamente en peticiones dirigidas a nuestra API (evita filtrar el JWT a dominios externos).
 */
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.token();
  const esNuestraApi =
    req.url === environment.apiUrl || req.url.startsWith(`${environment.apiUrl}/`);

  if (!token || !esNuestraApi) {
    return next(req);
  }

  const peticionConToken = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(peticionConToken);
};
