import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { API_ENDPOINTS, STORAGE_KEYS } from '../constants/api.constants';
import {
  AutenticarUsuarioSolicitud,
  JwtPayloadInfo,
  UsuarioAutenticado
} from '../models/auth.model';

/**
 * Servicio reactivo de autenticación JWT basado en Signals.
 * Gestiona el token en sessionStorage y programa auto-cierre de sesión al expirar mediante effect().
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _token = signal<string | null>(this.leerTokenInicial());
  private readonly _ahoraMs = signal<number>(Date.now());

  /** Token JWT activo o null si no existe sesión. */
  readonly token = this._token.asReadonly();

  /** Payload decodificado del JWT (solo para UI y expiración). */
  readonly payload = computed<JwtPayloadInfo | null>(() => {
    const tokenActual = this._token();
    return tokenActual ? this.decodificarPayload(tokenActual) : null;
  });

  /** Fecha de expiración en milisegundos epoch. */
  readonly expiraEnMs = computed<number | null>(() => {
    const info = this.payload();
    return info?.exp ? info.exp * 1000 : null;
  });

  /** Indica si existe un token válido y no expirado. */
  readonly isAuthenticated = computed<boolean>(() => {
    const exp = this.expiraEnMs();
    return exp !== null && exp > this._ahoraMs();
  });

  /** Rol activo extraído del JWT (OperadorLogistico o CoordinadorLogistico). */
  readonly rol = computed<string | null>(() => {
    const info = this.payload();
    if (!info) return null;
    return info.role ?? info['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ?? null;
  });

  /** Nombre de usuario extraído del JWT. */
  readonly nombreUsuario = computed<string | null>(() => this.payload()?.unique_name ?? null);

  /** Indica si el usuario autenticado tiene rol de Coordinador Logístico. */
  readonly esCoordinador = computed<boolean>(() => {
    const r = this.rol();
    return r === 'CoordinadorLogistico' || r === 'Administrator';
  });

  /** Indica si el usuario autenticado tiene rol de Operador Logístico. */
  readonly esOperador = computed<boolean>(() => this.rol() === 'OperadorLogistico');

  constructor() {
    // Effect 1: Cierre automático de sesión exactamente al expirar el token JWT
    effect((onCleanup) => {
      const exp = this.expiraEnMs();
      if (!exp) return;

      const restanteMs = Math.max(0, exp - Date.now());
      const timerId = setTimeout(() => {
        this.logout(true);
      }, restanteMs);

      onCleanup(() => clearTimeout(timerId));
    });
  }

  /**
   * Autentica al operador contra el backend y almacena el JWT emitido.
   */
  login(credenciales: AutenticarUsuarioSolicitud): Observable<UsuarioAutenticado> {
    return this.http
      .post<UsuarioAutenticado>(`${environment.apiUrl}${API_ENDPOINTS.authLogin}`, credenciales)
      .pipe(
        tap((respuesta) => {
          this.establecerToken(respuesta.token);
        })
      );
  }

  /**
   * Guarda el token JWT en memoria reactiva y sessionStorage.
   */
  establecerToken(token: string): void {
    sessionStorage.setItem(STORAGE_KEYS.jwtToken, token);
    this._ahoraMs.set(Date.now());
    this._token.set(token);
  }

  /**
   * Cierra la sesión actual limpiando el almacenamiento y redirigiendo al login.
   */
  logout(redirigirAlLogin = true, returnUrl?: string): void {
    sessionStorage.removeItem(STORAGE_KEYS.jwtToken);
    this._token.set(null);

    if (redirigirAlLogin) {
      void this.router.navigate(['/login'], {
        queryParams: returnUrl ? { returnUrl } : undefined
      });
    }
  }

  private leerTokenInicial(): string | null {
    const guardado = sessionStorage.getItem(STORAGE_KEYS.jwtToken);
    if (!guardado) return null;

    const info = this.decodificarPayload(guardado);
    if (!info?.exp || info.exp * 1000 <= Date.now()) {
      sessionStorage.removeItem(STORAGE_KEYS.jwtToken);
      return null;
    }

    return guardado;
  }

  private decodificarPayload(token: string): JwtPayloadInfo | null {
    try {
      const partes = token.split('.');
      if (partes.length !== 3) return null;

      const base64Url = partes[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64Url.padEnd(base64Url.length + ((4 - (base64Url.length % 4)) % 4), '=');
      const json = atob(padded);
      return JSON.parse(json) as JwtPayloadInfo;
    } catch {
      return null;
    }
  }
}
