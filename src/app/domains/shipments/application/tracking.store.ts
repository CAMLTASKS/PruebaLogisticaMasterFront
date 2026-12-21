import { Injectable, computed, inject, signal } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import {
  EnvioRegistrado,
  EtapaSeguimiento,
  ResumenEnvio
} from '../domain/models/shipment.model';
import { ShipmentApiService } from '../infrastructure/shipment-api.service';

/** Etapas ordenadas del flujo de seguimiento logístico. */
export const ETAPAS_SEGUIMIENTO: readonly EtapaSeguimiento[] = [
  'Admitido',
  'En tránsito',
  'En reparto',
  'Entregado'
];

/**
 * Resumen de indicadores operativos para la vista de agencia logística.
 */
export interface ResumenOperativoAgencia {
  readonly totalEnvios: number;
  readonly enProceso: number;
  readonly entregados: number;
  readonly totalFacturadoCop: number;
}

/**
 * Store reactivo basado en Signals para la operación de agencia,
 * selección de remesas, seguimiento de etapas y cálculo del envío más pronto a entregar.
 */
@Injectable({ providedIn: 'root' })
export class TrackingStore {
  private readonly shipmentApi = inject(ShipmentApiService);
  private readonly toastService = inject(ToastService);

  private readonly _envios = signal<readonly ResumenEnvio[]>([]);
  private readonly _remesaActiva = signal<number | null>(null);
  private readonly _detalleActivo = signal<EnvioRegistrado | null>(null);
  private readonly _cargandoLista = signal<boolean>(false);
  private readonly _cargandoDetalle = signal<boolean>(false);
  private readonly _errorCarga = signal<string | null>(null);
  private readonly _etapasPorRemesa = signal<Record<number, EtapaSeguimiento>>({});

  /** Lista resumida de envíos cargados desde el backend. */
  readonly envios = this._envios.asReadonly();

  /** Número de remesa actualmente seleccionado o null si ninguno está seleccionado. */
  readonly remesaActiva = this._remesaActiva.asReadonly();

  /** Detalle completo de la remesa seleccionada, si fue consultado. */
  readonly detalleActivo = this._detalleActivo.asReadonly();

  /** Indica si se está cargando el listado de envíos. */
  readonly cargandoLista = this._cargandoLista.asReadonly();

  /** Indica si se está cargando el detalle de una remesa. */
  readonly cargandoDetalle = this._cargandoDetalle.asReadonly();

  /** Mensaje de error de carga si falló la consulta a la API. */
  readonly errorCarga = this._errorCarga.asReadonly();

  /** Resumen del envío seleccionado o null si el operador aún no selecciona ninguno. */
  readonly envioActivo = computed<ResumenEnvio | null>(() => {
    const remesa = this._remesaActiva();
    if (remesa === null) return null;
    return this._envios().find((item) => item.numeroRemesa === remesa) ?? null;
  });

  /** Envío pendiente más próximo a entregar (prioriza 'En reparto' -> 'En tránsito' -> 'Admitido'). */
  readonly envioMasProntoAEntregar = computed<ResumenEnvio | null>(() => {
    const lista = this._envios();
    if (lista.length === 0) return null;

    const etapas = this._etapasPorRemesa();
    const prioridad: Record<EtapaSeguimiento, number> = {
      'En reparto': 0,
      'En tránsito': 1,
      Admitido: 2,
      Entregado: 3
    };

    const pendientes = lista.filter((item) => (etapas[item.numeroRemesa] ?? 'Admitido') !== 'Entregado');
    if (pendientes.length === 0) return null;

    return [...pendientes].sort((a, b) => {
      const pa = prioridad[etapas[a.numeroRemesa] ?? 'Admitido'];
      const pb = prioridad[etapas[b.numeroRemesa] ?? 'Admitido'];
      if (pa !== pb) return pa - pb;
      return a.numeroRemesa - b.numeroRemesa;
    })[0];
  });

  /** Indicadores operativos consolidados de la agencia. */
  readonly resumenAgencia = computed<ResumenOperativoAgencia>(() => {
    const lista = this._envios();
    const etapas = this._etapasPorRemesa();
    let entregados = 0;
    let totalFacturadoCop = 0;

    for (const item of lista) {
      if ((etapas[item.numeroRemesa] ?? 'Admitido') === 'Entregado') {
        entregados++;
      }
      totalFacturadoCop += item.totalPagadoCop;
    }

    return {
      totalEnvios: lista.length,
      enProceso: lista.length - entregados,
      entregados,
      totalFacturadoCop
    };
  });

  /** Etapa de seguimiento actual para la remesa activa. */
  readonly etapaActiva = computed<EtapaSeguimiento>(() => {
    const activo = this.envioActivo();
    if (!activo) return 'Admitido';
    return this._etapasPorRemesa()[activo.numeroRemesa] ?? 'Admitido';
  });

  /**
   * Obtiene la etapa operativa actual de cualquier remesa por su número.
   */
  obtenerEtapa(numeroRemesa: number): EtapaSeguimiento {
    return this._etapasPorRemesa()[numeroRemesa] ?? 'Admitido';
  }

  /**
   * Carga las remesas recientes desde la API sin forzar selección automática
   * si el usuario aún no ha elegido una guía.
   */
  cargarEnvios(): void {
    this._cargandoLista.set(true);
    this._errorCarga.set(null);

    this.shipmentApi.listar(1, 20).subscribe({
      next: (respuesta) => {
        this._envios.set(respuesta.elementos);
        this._cargandoLista.set(false);

        const actual = this._remesaActiva();
        if (actual === null) return;

        const siguePresente = respuesta.elementos.some((e) => e.numeroRemesa === actual);
        if (siguePresente) {
          this.seleccionarRemesa(actual);
        } else {
          this.limpiarSeleccion();
        }
      },
      error: () => {
        this._cargandoLista.set(false);
        this._errorCarga.set('No fue posible consultar las remesas registradas en el servidor.');
      }
    });
  }

  /**
   * Selecciona una remesa activa y consulta su detalle completo en la API.
   */
  seleccionarRemesa(numeroRemesa: number): void {
    this._remesaActiva.set(numeroRemesa);
    this._cargandoDetalle.set(true);

    this.shipmentApi.obtenerPorRemesa(numeroRemesa).subscribe({
      next: (detalle) => {
        if (this._remesaActiva() !== numeroRemesa) return;
        this._detalleActivo.set(detalle);
        this._cargandoDetalle.set(false);
      },
      error: () => {
        if (this._remesaActiva() !== numeroRemesa) return;
        this._detalleActivo.set(null);
        this._cargandoDetalle.set(false);
      }
    });
  }

  /**
   * Limpia la selección actual para volver a la vista general de agencia.
   */
  limpiarSeleccion(): void {
    this._remesaActiva.set(null);
    this._detalleActivo.set(null);
    this._cargandoDetalle.set(false);
  }

  /**
   * Actualiza la etapa visual de seguimiento para la remesa activa.
   */
  establecerEtapa(etapa: EtapaSeguimiento): void {
    const activo = this.envioActivo();
    if (!activo) return;

    this._etapasPorRemesa.update((mapa) => ({
      ...mapa,
      [activo.numeroRemesa]: etapa
    }));
    this.toastService.mostrar(`Remesa #${activo.numeroRemesa} actualizada a ${etapa}.`, 'success');
  }

  /**
   * Avanza cíclicamente la etapa visual de seguimiento para la remesa activa.
   */
  avanzarEtapa(): void {
    const actual = this.etapaActiva();
    const indice = ETAPAS_SEGUIMIENTO.indexOf(actual);
    const siguiente = ETAPAS_SEGUIMIENTO[(indice + 1) % ETAPAS_SEGUIMIENTO.length];
    this.establecerEtapa(siguiente);
  }
}
