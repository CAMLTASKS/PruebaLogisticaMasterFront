import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ProblemDetailsError } from '../../../core/models/auth.model';
import { ToastService } from '../../../core/services/toast.service';
import {
  CiudadCatalogo,
  ConfiguracionTarifaria,
  CrearEnvioSolicitud,
  LiquidacionPreview
} from '../domain/models/pricing-config.model';
import { EnvioRegistrado } from '../domain/models/shipment.model';
import { CatalogApiService } from '../infrastructure/catalog-api.service';
import { ShipmentApiService } from '../infrastructure/shipment-api.service';
import { TrackingStore } from './tracking.store';

/**
 * Datos estructurados para el modal de alerta cuando se supera un límite operativo.
 */
export interface AlertaRestriccionOperativa {
  readonly codigo: 'VOLUMEN' | 'VALOR_DECLARADO';
  readonly titulo: string;
  readonly detalle: string;
  readonly recomendacion: string;
  readonly valorActualTexto: string;
  readonly limitePermitidoTexto: string;
}

/**
 * Store reactivo basado en Signals (`signal`, `computed`, `effect`) para admisión,
 * pre-liquidación tarifaria en vivo (HU-03) y confirmación de venta (HU-04).
 */
@Injectable({ providedIn: 'root' })
export class ShipmentStore {
  private readonly catalogApi = inject(CatalogApiService);
  private readonly shipmentApi = inject(ShipmentApiService);
  private readonly trackingStore = inject(TrackingStore);
  private readonly toastService = inject(ToastService);

  private readonly _ciudades = signal<readonly CiudadCatalogo[]>([]);
  private readonly _configuracion = signal<ConfiguracionTarifaria | null>(null);
  private readonly _cargandoCatalogos = signal<boolean>(false);
  private readonly _enviando = signal<boolean>(false);
  private readonly _errorCatalogos = signal<string | null>(null);
  private readonly _errorEnvio = signal<string | null>(null);
  private readonly _ultimoEnvio = signal<EnvioRegistrado | null>(null);
  private readonly _alertaModal = signal<AlertaRestriccionOperativa | null>(null);
  private readonly _ultimaFirmaAlerta = signal<string | null>(null);
  private _claveIdempotenciaActiva: string | null = null;

  /** Señales de entrada dimensional y financiera para pre-cálculo reactivo. */
  readonly largoM = signal<number>(0);
  readonly anchoM = signal<number>(0);
  readonly altoM = signal<number>(0);
  readonly pesoKg = signal<number>(0);
  readonly valorDeclaradoCop = signal<number>(0);

  /** Catálogo DANE de ciudades capitales cargadas desde MySQL. */
  readonly ciudades = this._ciudades.asReadonly();

  /** Configuración tarifaria vigente cargada desde MySQL. */
  readonly configuracion = this._configuracion.asReadonly();

  /** Indica si se están cargando ciudades y tarifas. */
  readonly cargandoCatalogos = this._cargandoCatalogos.asReadonly();

  /** Indica si el envío está siendo procesado en el servidor. */
  readonly enviando = this._enviando.asReadonly();

  /** Mensaje de error al cargar catálogos/tarifas. */
  readonly errorCatalogos = this._errorCatalogos.asReadonly();

  /** Mensaje de error de validación o dominio retornado por el backend. */
  readonly errorEnvio = this._errorEnvio.asReadonly();

  /** Último envío registrado exitosamente con su remesa 1000001+ y factura asociada. */
  readonly ultimoEnvio = this._ultimoEnvio.asReadonly();

  /** Alerta operativa activa para mostrar en modal cuando se supera volumen o tope declarado. */
  readonly alertaModal = this._alertaModal.asReadonly();

  /** Volumen calculado en metros cúbicos (redondeado a 6 decimales). */
  readonly volumenM3 = computed<number>(() => {
    const l = this.largoM();
    const a = this.anchoM();
    const h = this.altoM();
    if (l <= 0 || a <= 0 || h <= 0) return 0;
    return Math.round(l * a * h * 1_000_000) / 1_000_000;
  });

  /** Indica si el volumen supera el límite operativo parametrizado (ej. 1.2 m³). */
  readonly volumenExcedido = computed<boolean>(() => {
    const cfg = this._configuracion();
    return cfg ? this.volumenM3() > cfg.volumenMaximoM3 : false;
  });

  /** Indica si el valor declarado supera el tope permitido (ej. $1.500.000 COP). */
  readonly valorDeclaradoExcedido = computed<boolean>(() => {
    const cfg = this._configuracion();
    return cfg ? this.valorDeclaradoCop() > cfg.valorDeclaradoMaximoCop : false;
  });

  /** Porcentaje de ocupación respecto al límite volumétrico (0 a 100+). */
  readonly porcentajeVolumen = computed<number>(() => {
    const max = this._configuracion()?.volumenMaximoM3 ?? 1.2;
    if (max <= 0) return 0;
    return Math.min(100, Math.round((this.volumenM3() / max) * 100));
  });

  /** Porcentaje de ocupación respecto al tope de valor declarado (0 a 100+). */
  readonly porcentajeValorDeclarado = computed<number>(() => {
    const max = this._configuracion()?.valorDeclaradoMaximoCop ?? 1_500_000;
    if (max <= 0) return 0;
    return Math.min(100, Math.round((this.valorDeclaradoCop() / max) * 100));
  });

  /**
   * Pre-liquidación reactiva completa en tiempo real.
   * Calcula los valores incluso si existe una restricción para que el operador visualice el impacto financiero.
   */
  readonly liquidacion = computed<LiquidacionPreview>(() => {
    const cfg = this._configuracion();
    const peso = this.pesoKg();
    const valorDecl = this.valorDeclaradoCop();
    const volExc = this.volumenExcedido();
    const valExc = this.valorDeclaradoExcedido();
    const vol = this.volumenM3();

    if (!cfg || (peso <= 0 && valorDecl <= 0)) {
      return {
        volumenM3: vol,
        volumenExcedido: volExc,
        valorDeclaradoExcedido: valExc,
        valorBrutoCop: 0,
        tasaRecargo: 0,
        cargoValorDeclaradoCop: 0,
        subtotalCop: 0,
        valorIvaCop: 0,
        totalCop: 0
      };
    }

    let valorBrutoCop = 0;
    if (peso > 0) {
      valorBrutoCop = cfg.tarifaBaseCop;
      if (peso > cfg.pesoBaseKg) {
        const kilosExtra = Math.ceil(peso - cfg.pesoBaseKg);
        valorBrutoCop += kilosExtra * cfg.tarifaKgAdicionalCop;
      }
      valorBrutoCop = this.redondear2(valorBrutoCop);
    }

    const rango = cfg.rangos.find(
      (r) => valorDecl > r.montoMinimoExclusivo && valorDecl <= r.montoMaximoInclusivo
    );
    const tasaRecargo = rango ? rango.tasaRecargo : 0;
    const cargoValorDeclaradoCop = this.redondear2(valorBrutoCop * tasaRecargo);
    const subtotalCop = this.redondear2(valorBrutoCop + cargoValorDeclaradoCop);
    const valorIvaCop = this.redondear2(subtotalCop * cfg.tasaIva);
    const totalCop = this.redondear2(subtotalCop + valorIvaCop);

    return {
      volumenM3: vol,
      volumenExcedido: volExc,
      valorDeclaradoExcedido: valExc,
      valorBrutoCop,
      tasaRecargo,
      cargoValorDeclaradoCop,
      subtotalCop,
      valorIvaCop,
      totalCop
    };
  });

  constructor() {
    effect(() => {
      const cfg = this._configuracion();
      if (!cfg) return;

      const vol = this.volumenM3();
      const valDecl = this.valorDeclaradoCop();
      const volExc = this.volumenExcedido();
      const valExc = this.valorDeclaradoExcedido();

      if (volExc) {
        const mensaje = `El volumen calculado (${vol.toFixed(3)} m³) supera el límite operativo de ${cfg.volumenMaximoM3} m³.`;
        this._errorEnvio.set(mensaje);

        const firma = `VOL:${vol.toFixed(3)}`;
        if (this._ultimaFirmaAlerta() !== firma) {
          this._ultimaFirmaAlerta.set(firma);
          this._alertaModal.set({
            codigo: 'VOLUMEN',
            titulo: 'Límite volumétrico excedido',
            detalle: mensaje,
            recomendacion:
              'Ingresa las dimensiones en metros (ejemplo: 0.40 × 0.30 × 0.20 m). Si el paquete supera 1.2 m³, no puede admitirse por esta modalidad.',
            valorActualTexto: `${vol.toFixed(3)} m³`,
            limitePermitidoTexto: `${cfg.volumenMaximoM3} m³`
          });
        }
      } else if (valExc) {
        const maxTexto = `$${cfg.valorDeclaradoMaximoCop.toLocaleString('es-CO')} COP`;
        const valTexto = `$${valDecl.toLocaleString('es-CO')} COP`;
        const mensaje = `El valor declarado (${valTexto}) supera el tope máximo permitido de ${maxTexto}.`;
        this._errorEnvio.set(mensaje);

        const firma = `VAL:${valDecl}`;
        if (this._ultimaFirmaAlerta() !== firma) {
          this._ultimaFirmaAlerta.set(firma);
          this._alertaModal.set({
            codigo: 'VALOR_DECLARADO',
            titulo: 'Valor declarado fuera de tope',
            detalle: mensaje,
            recomendacion:
              'Ajusta el valor declarado dentro del rango asegurado permitido o fracciona la mercancía en envíos independientes.',
            valorActualTexto: valTexto,
            limitePermitidoTexto: maxTexto
          });
        }
      } else {
        this._ultimaFirmaAlerta.set(null);
      }
    });
  }

  /**
   * Carga en paralelo el catálogo de ciudades y las tarifas vigentes desde MySQL.
   */
  cargarCatalogosYConfiguracion(): void {
    this._cargandoCatalogos.set(true);
    this._errorCatalogos.set(null);

    forkJoin({
      ciudades: this.catalogApi.listarCiudades(),
      configuracion: this.catalogApi.obtenerConfiguracionTarifaria()
    }).subscribe({
      next: ({ ciudades, configuracion }) => {
        this._ciudades.set(ciudades);
        this._configuracion.set(configuracion);
        this._cargandoCatalogos.set(false);
      },
      error: () => {
        this._cargandoCatalogos.set(false);
        this._errorCatalogos.set(
          'No fue posible cargar el catálogo de ciudades o la configuración tarifaria.'
        );
      }
    });
  }

  /**
   * Actualiza los valores numéricos de paquete para disparar la liquidación reactiva.
   */
  actualizarDimensionesYValor(datos: {
    largoM: number;
    anchoM: number;
    altoM: number;
    pesoKg: number;
    valorDeclaradoCop: number;
  }): void {
    this._errorEnvio.set(null);
    this.largoM.set(datos.largoM);
    this.anchoM.set(datos.anchoM);
    this.altoM.set(datos.altoM);
    this.pesoKg.set(datos.pesoKg);
    this.valorDeclaradoCop.set(datos.valorDeclaradoCop);
  }

  /**
   * Cierra el modal de restricción operativa manteniendo el bloqueo de envío hasta corregir los datos.
   */
  cerrarAlertaModal(): void {
    this._alertaModal.set(null);
  }

  /**
   * Envía la admisión al backend con clave Idempotency-Key, almacena el resultado confirmado y refresca el TrackingStore.
   */
  registrarEnvio(solicitud: CrearEnvioSolicitud, alCompletar?: (creado: EnvioRegistrado) => void): void {
    if (this._enviando() || this.volumenExcedido() || this.valorDeclaradoExcedido()) return;

    if (!this._claveIdempotenciaActiva) {
      this._claveIdempotenciaActiva = crypto.randomUUID();
    }

    this._enviando.set(true);
    this._errorEnvio.set(null);

    this.shipmentApi.crear(solicitud, this._claveIdempotenciaActiva).subscribe({
      next: (creado) => {
        this._claveIdempotenciaActiva = null;
        this._enviando.set(false);
        this._ultimoEnvio.set(creado);
        this.trackingStore.cargarEnvios();
        this.toastService.mostrar(
          `Envío registrado con Remesa #${creado.numeroRemesa}.`,
          'success'
        );
        alCompletar?.(creado);
      },
      error: (err: unknown) => {
        this._enviando.set(false);
        this._errorEnvio.set(this.extraerMensajeProblemDetails(err));
      }
    });
  }

  /**
   * Limpia el último envío confirmado y reinicia las señales de liquidación para una nueva venta.
   */
  reiniciarAdmision(): void {
    this._claveIdempotenciaActiva = null;
    this._ultimoEnvio.set(null);
    this._errorEnvio.set(null);
    this._alertaModal.set(null);
    this._ultimaFirmaAlerta.set(null);
    this.largoM.set(0);
    this.anchoM.set(0);
    this.altoM.set(0);
    this.pesoKg.set(0);
    this.valorDeclaradoCop.set(0);
  }

  private redondear2(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }

  private extraerMensajeProblemDetails(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const cuerpo = err.error as ProblemDetailsError | null;
      if (cuerpo?.detail) return cuerpo.detail;
      if (cuerpo?.title) return cuerpo.title;
      if (err.status === 0) return 'No hay conexión con el servidor de admisión.';
    }
    return 'No fue posible registrar el envío. Verifica los datos ingresados.';
  }
}


