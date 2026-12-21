import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { ProblemDetailsError } from '../../../core/models/auth.model';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  ETIQUETAS_ESTADO_LOGISTICO,
  EnvioRegistrado,
  EtapaSeguimiento,
  ResumenEnvio
} from '../domain/models/shipment.model';
import { ShipmentApiService } from '../infrastructure/shipment-api.service';

/** Etapas ordenadas del ciclo de vida logístico real de una remesa. */
export const ETAPAS_SEGUIMIENTO: readonly EtapaSeguimiento[] = [
  'Admitido',
  'EnBodegaOrigen',
  'EnTransito',
  'EnCentroDistribucion',
  'EnReparto',
  'Novedad',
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
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  private readonly _envios = signal<readonly ResumenEnvio[]>([]);
  private readonly _remesaActiva = signal<number | null>(null);
  private readonly _detalleActivo = signal<EnvioRegistrado | null>(null);
  private readonly _cargandoLista = signal<boolean>(false);
  private readonly _cargandoDetalle = signal<boolean>(false);
  private readonly _actualizandoSeguimiento = signal<boolean>(false);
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

  /** Indica si se está guardando un cambio de estado o dirección en la API. */
  readonly actualizandoSeguimiento = this._actualizandoSeguimiento.asReadonly();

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
      EnReparto: 0,
      EnCentroDistribucion: 1,
      EnTransito: 2,
      EnBodegaOrigen: 3,
      Novedad: 4,
      Admitido: 5,
      Entregado: 6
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
    return (
      this._etapasPorRemesa()[activo.numeroRemesa] ??
      this._detalleActivo()?.estadoLogistico ??
      activo.estadoLogistico ??
      'Admitido'
    );
  });

  /**
   * Obtiene la etapa operativa actual de cualquier remesa por su número.
   */
  obtenerEtapa(numeroRemesa: number): EtapaSeguimiento {
    const mapa = this._etapasPorRemesa()[numeroRemesa];
    if (mapa) return mapa;
    const item = this._envios().find((e) => e.numeroRemesa === numeroRemesa);
    return item?.estadoLogistico ?? 'Admitido';
  }

  /**
   * Carga las remesas recientes desde la API sin forzar selección automática
   * si el usuario aún no ha elegido una guía.
   */
  cargarEnvios(): void {
    // Si está autenticado como Operador Logístico (sin permiso de listado global), evita 403 automático
    if (this.authService.isAuthenticated() && !this.authService.esCoordinador()) {
      this._cargandoLista.set(false);
      return;
    }

    this._cargandoLista.set(true);
    this._errorCarga.set(null);

    this.shipmentApi.listar(1, 20).subscribe({
      next: (respuesta) => {
        this._envios.set(respuesta.elementos);
        this._cargandoLista.set(false);
        this.hidratarEtapasDesdeLista(respuesta.elementos);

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
        if (detalle.estadoLogistico) {
          this.actualizarMapaEtapa(detalle.numeroRemesa, detalle.estadoLogistico);
        }
      },
      error: () => {
        if (this._remesaActiva() !== numeroRemesa) return;
        this._detalleActivo.set(null);
        this._cargandoDetalle.set(false);
      }
    });
  }

  /**
   * Busca una guía específica en la API por número de remesa y la carga para visualización completa.
   */
  buscarYSeleccionarRemesa(numeroRemesa: number): void {
    this._cargandoDetalle.set(true);

    this.shipmentApi.obtenerPorRemesa(numeroRemesa).subscribe({
      next: (detalle) => {
        const existeEnLista = this._envios().some((e) => e.numeroRemesa === detalle.numeroRemesa);
        if (!existeEnLista) {
          const resumen: ResumenEnvio = {
            numeroRemesa: detalle.numeroRemesa,
            ciudadOrigen: detalle.remitente.nombreCiudad,
            direccionOrigen: detalle.remitente.direccion,
            ciudadDestino: detalle.destinatario.nombreCiudad,
            direccionDestino: detalle.destinatario.direccion,
            pesoKg: detalle.pesoKg,
            volumenM3: detalle.volumenM3,
            valorDeclaradoCop: detalle.valorDeclaradoCop,
            totalPagadoCop: detalle.liquidacion.totalCop,
            fechaCreacionUtc: detalle.fechaCreacionUtc
          };
          this._envios.update((lista) => [resumen, ...lista]);
        }

        this._remesaActiva.set(detalle.numeroRemesa);
        this._detalleActivo.set(detalle);
        this._cargandoDetalle.set(false);
        if (detalle.estadoLogistico) {
          this.actualizarMapaEtapa(detalle.numeroRemesa, detalle.estadoLogistico);
        }
        this.toastService.mostrar(`Guía #${detalle.numeroRemesa} cargada.`, 'success');
      },
      error: () => {
        this._cargandoDetalle.set(false);
        this.toastService.mostrar(`No se encontró la guía #${numeroRemesa}.`, 'error');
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
   * Persiste en la API un cambio de estado logístico y/o dirección de destino de la remesa activa.
   */
  actualizarSeguimiento(
    estadoLogistico: EtapaSeguimiento,
    nuevaDireccionDestino?: string | null,
    observacion?: string | null
  ): void {
    const activo = this.envioActivo();
    if (!activo) return;

    this._actualizandoSeguimiento.set(true);
    this.shipmentApi
      .actualizarSeguimiento(activo.numeroRemesa, {
        estadoLogistico,
        nuevaDireccionDestino: nuevaDireccionDestino || null,
        observacion: observacion || null
      })
      .subscribe({
        next: (actualizado) => {
          this._actualizandoSeguimiento.set(false);
          this._detalleActivo.set(actualizado);
          const estadoFinal = actualizado.estadoLogistico ?? estadoLogistico;

          this._etapasPorRemesa.update((mapa) => ({
            ...mapa,
            [activo.numeroRemesa]: estadoFinal
          }));

          this._envios.update((lista) =>
            lista.map((item) =>
              item.numeroRemesa === activo.numeroRemesa
                ? {
                    ...item,
                    direccionDestino: actualizado.destinatario.direccion,
                    estadoLogistico: estadoFinal
                  }
                : item
            )
          );

          this.toastService.mostrar(
            `Remesa #${activo.numeroRemesa} actualizada a ${ETIQUETAS_ESTADO_LOGISTICO[estadoFinal]}.`,
            'success'
          );
        },
        error: (err: unknown) => {
          this._actualizandoSeguimiento.set(false);
          let mensaje = 'No fue posible actualizar el seguimiento de la remesa.';
          if (err instanceof HttpErrorResponse) {
            const cuerpo = err.error as ProblemDetailsError | null;
            if (cuerpo?.detail) mensaje = cuerpo.detail;
          }
          this.toastService.mostrar(mensaje, 'error');
        }
      });
  }

  /**
   * Actualiza y persiste la etapa seleccionada para la remesa activa.
   */
  establecerEtapa(etapa: EtapaSeguimiento): void {
    this.actualizarSeguimiento(etapa);
  }

  /**
   * Avanza al siguiente estado logístico operativo de la remesa activa.
   */
  avanzarEtapa(): void {
    const actual = this.etapaActiva();
    if (actual === 'Entregado') return;
    const ordenNormal: readonly EtapaSeguimiento[] = [
      'Admitido',
      'EnBodegaOrigen',
      'EnTransito',
      'EnCentroDistribucion',
      'EnReparto',
      'Entregado'
    ];
    const indice = ordenNormal.indexOf(actual);
    const siguiente = indice >= 0 && indice < ordenNormal.length - 1 ? ordenNormal[indice + 1] : 'Entregado';
    this.actualizarSeguimiento(siguiente);
  }

  /**
   * Aplica una actualización recibida en tiempo real vía SignalR sin recargar la página.
   */
  aplicarActualizacionTiempoReal(envio: EnvioRegistrado, esNuevo: boolean): void {
    const resumen: ResumenEnvio = {
      numeroRemesa: envio.numeroRemesa,
      ciudadOrigen: envio.remitente.nombreCiudad,
      direccionOrigen: envio.remitente.direccion,
      ciudadDestino: envio.destinatario.nombreCiudad,
      direccionDestino: envio.destinatario.direccion,
      pesoKg: envio.pesoKg,
      volumenM3: envio.volumenM3,
      valorDeclaradoCop: envio.valorDeclaradoCop,
      totalPagadoCop: envio.liquidacion.totalCop,
      fechaCreacionUtc: envio.fechaCreacionUtc,
      estadoLogistico: envio.estadoLogistico
    };

    this._envios.update((lista) => {
      const existe = lista.some((e) => e.numeroRemesa === envio.numeroRemesa);
      if (existe) {
        return lista.map((e) => (e.numeroRemesa === envio.numeroRemesa ? resumen : e));
      }
      return esNuevo ? [resumen, ...lista] : lista;
    });

    this.actualizarMapaEtapa(envio.numeroRemesa, envio.estadoLogistico ?? 'Admitido');
    if (this._detalleActivo()?.numeroRemesa === envio.numeroRemesa) {
      this._detalleActivo.set(envio);
    }
  }

  private hidratarEtapasDesdeLista(elementos: readonly ResumenEnvio[]): void {
    this._etapasPorRemesa.update((actual) => {
      const siguiente = { ...actual };
      for (const item of elementos) {
        if (item.estadoLogistico) {
          siguiente[item.numeroRemesa] = item.estadoLogistico;
        }
      }
      return siguiente;
    });
  }

  private actualizarMapaEtapa(numeroRemesa: number, etapa: EtapaSeguimiento): void {
    this._etapasPorRemesa.update((actual) => ({
      ...actual,
      [numeroRemesa]: etapa
    }));
  }
}
