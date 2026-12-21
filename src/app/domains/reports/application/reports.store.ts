import { Injectable, computed, inject, signal } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import {
  EnvioRegistrado,
  ResumenEnvio
} from '../../../domains/shipments/domain/models/shipment.model';
import { ShipmentApiService } from '../../../domains/shipments/infrastructure/shipment-api.service';
import { TipoDocumentoImpresion } from '../../../shared/ui/print-dialog-modal/print-dialog-modal.component';

/** Estadística agrupada por ciudad destino para el gráfico de barras. */
export interface EstadisticaDestino {
  readonly ciudad: string;
  readonly cantidad: number;
  readonly totalCop: number;
  readonly porcentajeAncho: number;
}

/** Distribución de envíos por tramo de peso (tarifa base vs peso adicional). */
export interface DistribucionPeso {
  readonly hasta5Kg: number;
  readonly masDe5Kg: number;
  readonly porcentajeHasta5: number;
  readonly porcentajeMas5: number;
}

const TAMANO_PAGINA_REPORTES = 10;

/**
 * Store reactivo para la cuadrícula de reportes de ventas (HU-05),
 * gráficos analíticos, paginación incremental ("Ver más"), inspector y reimpresión.
 */
@Injectable({ providedIn: 'root' })
export class ReportsStore {
  private readonly shipmentApi = inject(ShipmentApiService);
  private readonly toastService = inject(ToastService);

  private readonly _envios = signal<readonly ResumenEnvio[]>([]);
  private readonly _paginaActual = signal<number>(1);
  private readonly _totalRegistros = signal<number>(0);
  private readonly _cargando = signal<boolean>(false);
  private readonly _cargandoMas = signal<boolean>(false);
  private readonly _error = signal<string | null>(null);
  private readonly _detalleSeleccionado = signal<EnvioRegistrado | null>(null);
  private readonly _documentoImpresion = signal<TipoDocumentoImpresion | null>(null);

  /** Término de búsqueda libre sobre remesa, ciudad o dirección. */
  readonly terminoBusqueda = signal<string>('');

  /** Listado acumulado de ventas cargadas. */
  readonly envios = this._envios.asReadonly();

  /** Total de registros reportados por el backend. */
  readonly totalRegistros = this._totalRegistros.asReadonly();

  /** Indica si la consulta inicial está en curso. */
  readonly cargando = this._cargando.asReadonly();

  /** Indica si se está cargando una página adicional ("Ver más"). */
  readonly cargandoMas = this._cargandoMas.asReadonly();

  /** Error de red o servidor al consultar reportes. */
  readonly error = this._error.asReadonly();

  /** Detalle completo seleccionado para el panel inspector o impresión. */
  readonly detalleSeleccionado = this._detalleSeleccionado.asReadonly();

  /** Tipo de documento actualmente abierto en el modal de impresión. */
  readonly documentoImpresion = this._documentoImpresion.asReadonly();

  /** Indica si existen más registros por cargar en el servidor. */
  readonly hayMasRegistros = computed<boolean>(
    () => this._envios().length < this._totalRegistros()
  );

  /** Cantidad de registros pendientes por cargar. */
  readonly registrosRestantes = computed<number>(() =>
    Math.max(0, this._totalRegistros() - this._envios().length)
  );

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

  /** Top 5 ciudades destino por volumen de facturación para el gráfico operativo. */
  readonly estadisticasPorDestino = computed<readonly EstadisticaDestino[]>(() => {
    const lista = this.enviosFiltrados();
    if (lista.length === 0) return [];

    const mapa = new Map<string, { cantidad: number; totalCop: number }>();
    for (const item of lista) {
      const actual = mapa.get(item.ciudadDestino) ?? { cantidad: 0, totalCop: 0 };
      mapa.set(item.ciudadDestino, {
        cantidad: actual.cantidad + 1,
        totalCop: actual.totalCop + item.totalPagadoCop
      });
    }

    const ordenado = [...mapa.entries()]
      .map(([ciudad, datos]) => ({ ciudad, ...datos }))
      .sort((a, b) => b.totalCop - a.totalCop)
      .slice(0, 5);

    const maxTotal = ordenado[0]?.totalCop || 1;
    return ordenado.map((item) => ({
      ...item,
      porcentajeAncho: Math.max(12, Math.round((item.totalCop / maxTotal) * 100))
    }));
  });

  /** Distribución de envíos entre tarifa base (<= 5 kg) y peso adicional (> 5 kg). */
  readonly distribucionPeso = computed<DistribucionPeso>(() => {
    const lista = this.enviosFiltrados();
    const total = lista.length;
    if (total === 0) {
      return { hasta5Kg: 0, masDe5Kg: 0, porcentajeHasta5: 0, porcentajeMas5: 0 };
    }

    const hasta5Kg = lista.filter((item) => item.pesoKg <= 5).length;
    const masDe5Kg = total - hasta5Kg;
    const porcentajeHasta5 = Math.round((hasta5Kg / total) * 100);
    return {
      hasta5Kg,
      masDe5Kg,
      porcentajeHasta5,
      porcentajeMas5: 100 - porcentajeHasta5
    };
  });

  /**
   * Consulta la primera página de envíos registrados para poblar el reporte.
   */
  cargarReportes(): void {
    this._cargando.set(true);
    this._error.set(null);
    this._paginaActual.set(1);

    this.shipmentApi.listar(1, TAMANO_PAGINA_REPORTES).subscribe({
      next: (res) => {
        this._envios.set(res.elementos);
        this._totalRegistros.set(res.totalRegistros);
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
   * Carga la siguiente página de registros y la agrega al listado acumulado ("Ver más").
   */
  cargarMas(): void {
    if (this._cargandoMas() || !this.hayMasRegistros()) return;

    const siguientePagina = this._paginaActual() + 1;
    this._cargandoMas.set(true);

    this.shipmentApi.listar(siguientePagina, TAMANO_PAGINA_REPORTES).subscribe({
      next: (res) => {
        this._envios.update((prev) => [...prev, ...res.elementos]);
        this._paginaActual.set(siguientePagina);
        this._totalRegistros.set(res.totalRegistros);
        this._cargandoMas.set(false);
      },
      error: () => {
        this._cargandoMas.set(false);
        this.toastService.mostrar('No fue posible cargar más registros.', 'error');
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
      },
      error: () => {
        this.toastService.mostrar(`No se pudo cargar el detalle de la remesa #${numeroRemesa}.`, 'error');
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
      },
      error: () => {
        this.toastService.mostrar(`No se pudo cargar el comprobante de la remesa #${numeroRemesa}.`, 'error');
      }
    });
  }

  /** Cierra el modal de impresión activo. */
  cerrarImpresion(): void {
    this._documentoImpresion.set(null);
  }
}
