import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ActualizarParametroSolicitud,
  ActualizarRangoSolicitud,
  ActualizarUsuarioEstadoSolicitud,
  CrearUsuarioSolicitud,
  ParametroTarifarioAdmin,
  RangoAdmin,
  RegistroAuditoria,
  UsuarioAdmin
} from '../domain/models/admin.model';

/**
 * Adaptador HTTP de infraestructura para parametrías tarifarias y gestión de usuarios.
 */
@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin`;

  /** Lista todos los parámetros tarifarios desde MySQL. */
  listarParametros(): Observable<readonly ParametroTarifarioAdmin[]> {
    return this.http.get<readonly ParametroTarifarioAdmin[]>(`${this.baseUrl}/parameters`);
  }

  /** Actualiza un parámetro tarifario en caliente. */
  actualizarParametro(
    clave: string,
    solicitud: ActualizarParametroSolicitud
  ): Observable<ParametroTarifarioAdmin> {
    return this.http.put<ParametroTarifarioAdmin>(`${this.baseUrl}/parameters/${clave}`, solicitud);
  }

  /** Lista todas las escalas de valor declarado. */
  listarRangos(): Observable<readonly RangoAdmin[]> {
    return this.http.get<readonly RangoAdmin[]>(`${this.baseUrl}/tiers`);
  }

  /** Actualiza la tasa y estado de una escala de valor declarado. */
  actualizarRango(id: number, solicitud: ActualizarRangoSolicitud): Observable<RangoAdmin> {
    return this.http.put<RangoAdmin>(`${this.baseUrl}/tiers/${id}`, solicitud);
  }

  /** Lista los usuarios registrados en la plataforma. */
  listarUsuarios(): Observable<readonly UsuarioAdmin[]> {
    return this.http.get<readonly UsuarioAdmin[]>(`${this.baseUrl}/users`);
  }

  /** Crea un nuevo usuario operador o coordinador. */
  crearUsuario(solicitud: CrearUsuarioSolicitud): Observable<UsuarioAdmin> {
    return this.http.post<UsuarioAdmin>(`${this.baseUrl}/users`, solicitud);
  }

  /** Actualiza el rol y estado activo de un usuario existente. */
  actualizarUsuario(
    id: string,
    solicitud: ActualizarUsuarioEstadoSolicitud
  ): Observable<UsuarioAdmin> {
    return this.http.patch<UsuarioAdmin>(`${this.baseUrl}/users/${id}`, solicitud);
  }

  /** Consulta los registros recientes de la bitácora inmutable de auditoría. */
  listarAuditoria(limite = 100): Observable<readonly RegistroAuditoria[]> {
    return this.http.get<readonly RegistroAuditoria[]>(`${this.baseUrl}/audit-logs?limite=${limite}`);
  }
}
