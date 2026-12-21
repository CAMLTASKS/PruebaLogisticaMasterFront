import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_ENDPOINTS } from '../../../core/constants/api.constants';
import { environment } from '../../../../environments/environment';
import {
  CiudadCatalogo,
  ConfiguracionTarifaria
} from '../domain/models/pricing-config.model';

/**
 * Adaptador HTTP de infraestructura para consultar el catálogo DANE de ciudades
 * y la configuración tarifaria viva desde la base de datos.
 */
@Injectable({ providedIn: 'root' })
export class CatalogApiService {
  private readonly http = inject(HttpClient);

  /**
   * Obtiene todas las ciudades capitales DANE disponibles.
   */
  listarCiudades(): Observable<readonly CiudadCatalogo[]> {
    return this.http.get<readonly CiudadCatalogo[]>(
      `${environment.apiUrl}${API_ENDPOINTS.cities}`
    );
  }

  /**
   * Obtiene los parámetros y rangos tarifarios vigentes desde MySQL.
   */
  obtenerConfiguracionTarifaria(): Observable<ConfiguracionTarifaria> {
    return this.http.get<ConfiguracionTarifaria>(
      `${environment.apiUrl}${API_ENDPOINTS.pricingConfig}`
    );
  }
}
