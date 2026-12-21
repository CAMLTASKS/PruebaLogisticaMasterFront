import { Injectable, computed, inject, signal } from '@angular/core';
import {
  EnvioRegistrado,
  ResumenEnvio
} from '../../../domains/shipments/domain/models/shipment.model';
import { ShipmentApiService } from '../../../domains/shipments/infrastructure/shipment-api.service';
import { TipoDocumentoImpresion } from '../../../shared/ui/print-dialog-modal/print-dialog-modal.component';

/**
 * Store reactivo para la cuadrícula de reportes de ventas (HU-05),
 * panel inspector en vivo y flujo de reimpresión de guía o factura.
 */
@Injectable({ providedIn: 'root' })
export class ReportsStore {
  private readonly shipmentApi = inject(ShipmentApiService);

  private readonly _envios = signal<readonly ResumenEnvio[]>([]);
  private readonly _cargando = signal<boolean>(false);
  private readonly _error = signal<string | null>(null);
  private readonly _detalleSeleccionado = signal<EnvioRegistrado | null>(null);
  private readonly _documentoImpresion = signal<TipoDocumentoImpresion | null>(null);

  /** Término de búsqueda libre sobre remesa, ciudad o dirección. */
  readonly terminoBusqueda = signal<string>('');

  /** Listado completo de ventas cargadas. */
  readonly envios = this._envios.asReadonly();

  /** Indica si la consulta de reportes está en curso. */
  readonly cargando = this._cargando.asReadonly();

  /** Error de red o servidor al consultar reportes. */
  readonly error = this._error.asReadonly();

  /** Detalle completo seleccionado para el panel inspector o impresión. */
  readonly detalleSeleccionado = this._detalleSeleccionado.asReadonly();

  /** Tipo de documento actualmente abierto en el modal de impresión. */
  readonly documentoImpresion = this._documentoImpresion.asReadonly();

  /** Filas filtradas reactivamente según el término de búsqueda. */
  readonly enviosFiltrados = computed<readonly ResumenEnvio[]>(() => {
    const q = this.terminoBusqueda().trim().toLowerCase();
    const lista = this._envios();
    if (!q) return lista;

    return lista.filter(
      (item) =>
        String(item.numeroRemesa).includes(q) ||
        item.ciudadOrigen.toLowerCase().includes(q) ||
        item.ciudadDestino.toLowerCase().includes(q) ||
        item.direccionOrigen.toLowerCase().includes(q) ||
        item.direccionDestino.toLowerCase().includes(q)
    );
  });

  /** Total facturado acumulado sobre los registros visibles. */
  readonly totalFacturado = computed<number>(() =>
    this.enviosFiltrados().reduce((acc, item) => acc + item.totalPagadoCop, 0)
  );

  /**
   * Consulta los envíos registrados en el backend para poblar la cuadrícula de reportes.
   */
  cargarReportes(): void {
    this._cargando.set(true);
    this._error.set(null);

    this.shipmentApi.listar(1, 50).subscribe({
      next: (res) => {
        this._envios.set(res.elementos);
        this._cargando.set(false);
        if (res.elementos.length > 0 && !this._detalleSeleccionado()) {
          this.seleccionarEnvio(res.elementos[0].numeroRemesa);
        }
      },
      error: () => {
        this._cargando.set(false);
        this._error.set('No fue posible consultar el reporte de ventas.');
      }
    });
  }

  /**
   * Consulta el detalle de una remesa para mostrarlo en el panel inspector.
   */
  seleccionarEnvio(numeroRemesa: number): void {
    this.shipmentApi.obtenerPorRemesa(numeroRemesa).subscribe({
      next: (detalle) => {
        this._detalleSeleccionado.set(detalle);
      }
    });
  }

  /**
   * Carga la remesa seleccionada y abre el modal de impresión de Guía o Factura.
   */
  abrirImpresion(numeroRemesa: number, tipo: TipoDocumentoImpresion): void {
    const actual = this._detalleSeleccionado();
    if (actual && actual.numeroRemesa === numeroRemesa) {
      this._documentoImpresion.set(tipo);
      return;
    }

    this.shipmentApi.obtenerPorRemesa(numeroRemesa).subscribe({
      next: (detalle) => {
        this._detalleSeleccionado.set(detalle);
        this._documentoImpresion.set(tipo);
      }
    });
  }

  /** Cierra el modal de impresión activo. */
  cerrarImpresion(): void {
    this._documentoImpresion.set(null);
  }
}
