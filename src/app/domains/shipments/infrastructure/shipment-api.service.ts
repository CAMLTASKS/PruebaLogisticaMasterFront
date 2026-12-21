import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_ENDPOINTS } from '../../../core/constants/api.constants';
import { environment } from '../../../../environments/environment';
import {
  CrearEnvioSolicitud
} from '../domain/models/pricing-config.model';
import {
  ActualizarSeguimientoSolicitud,
  EnvioRegistrado,
  ResultadoPaginado,
  ResumenEnvio
} from '../domain/models/shipment.model';

/**
 * Adaptador HTTP de infraestructura para consultar envíos y remesas en la API .NET.
 */
@Injectable({ providedIn: 'root' })
export class ShipmentApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}${API_ENDPOINTS.shipments}`;

  /**
   * Consulta el listado paginado de envíos registrados.
   */
  listar(
    pagina = 1,
    tamanoPagina = 20,
    numeroRemesa?: number
  ): Observable<ResultadoPaginado<ResumenEnvio>> {
    let params = new HttpParams()
      .set('pagina', pagina.toString())
      .set('tamanoPagina', tamanoPagina.toString());

    if (numeroRemesa !== undefined && numeroRemesa !== null) {
      params = params.set('numeroRemesa', numeroRemesa.toString());
    }

    return this.http.get<ResultadoPaginado<ResumenEnvio>>(this.baseUrl, { params });
  }

  /**
   * Obtiene el detalle completo de un envío y su factura por número de remesa.
   */
  obtenerPorRemesa(numeroRemesa: number): Observable<EnvioRegistrado> {
    return this.http.get<EnvioRegistrado>(`${this.baseUrl}/${numeroRemesa}`);
  }

  /**
   * Registra un nuevo envío en el backend (recalcula en dominio y emite consecutivo y factura).
   * Envía encabezado Idempotency-Key para evitar remesas duplicadas ante doble clic o reintentos.
   */
  crear(solicitud: CrearEnvioSolicitud, claveIdempotencia?: string): Observable<EnvioRegistrado> {
    const headers = claveIdempotencia
      ? new HttpHeaders({ 'Idempotency-Key': claveIdempotencia })
      : undefined;

    return this.http.post<EnvioRegistrado>(this.baseUrl, solicitud, { headers });
  }

  /**
   * Actualiza el estado logístico y/o dirección de destino de una remesa en el servidor.
   */
  actualizarSeguimiento(
    numeroRemesa: number,
    solicitud: ActualizarSeguimientoSolicitud
  ): Observable<EnvioRegistrado> {
    return this.http.patch<EnvioRegistrado>(`${this.baseUrl}/${numeroRemesa}/tracking`, solicitud);
  }
}
