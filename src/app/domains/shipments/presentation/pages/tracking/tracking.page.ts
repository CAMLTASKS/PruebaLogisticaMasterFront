import { CurrencyPipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../../core/services/auth.service';
import { ToastService } from '../../../../../core/services/toast.service';
import { StrictInputDirective } from '../../../../../shared/directives/strict-input.directive';
import { BarcodeSvgComponent } from '../../../../../shared/ui/barcode-svg/barcode-svg.component';
import { AppIconComponent } from '../../../../../shared/ui/icon/icon.component';
import {
  PrintDialogModalComponent,
  TipoDocumentoImpresion
} from '../../../../../shared/ui/print-dialog-modal/print-dialog-modal.component';
import {
  ColombiaMapComponent,
  ModoMapaLogistico
} from '../../../../../shared/ui/colombia-map/colombia-map.component';
import { ETAPAS_SEGUIMIENTO, TrackingStore } from '../../../application/tracking.store';
import {
  ETIQUETAS_ESTADO_LOGISTICO,
  EtapaSeguimiento
} from '../../../domain/models/shipment.model';

interface MarcaReloj {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly principal: boolean;
}

const MARCAS_RELOJ: readonly MarcaReloj[] = Array.from({ length: 12 }, (_, idx) => {
  const rad = ((idx * 30 - 90) * Math.PI) / 180;
  const rOut = 79;
  const rIn = idx % 3 === 0 ? 70 : 74;
  return {
    x1: Number((100 + Math.cos(rad) * rIn).toFixed(2)),
    y1: Number((100 + Math.sin(rad) * rIn).toFixed(2)),
    x2: Number((100 + Math.cos(rad) * rOut).toFixed(2)),
    y2: Number((100 + Math.sin(rad) * rOut).toFixed(2)),
    principal: idx % 3 === 0
  };
});

/** Circunferencia para el gráfico de dona SVG (r = 38). */
const CIRCUNFERENCIA_DONA = 2 * Math.PI * 38;

/**
 * Vista inicial operativa de la agencia logística (Rastreo y Seguimiento en Bento Grid),
 * con mapa adaptativo según estado, reloj operativo con usuario, caja de entrega,
 * reporte gráfico de estado y bandeja de remesas conectada en tiempo real con la API.
 */
@Component({
  selector: 'app-tracking-page',
  imports: [
    CurrencyPipe,
    DecimalPipe,
    RouterLink,
    ColombiaMapComponent,
    BarcodeSvgComponent,
    AppIconComponent,
    StrictInputDirective,
    PrintDialogModalComponent
  ],
  templateUrl: './tracking.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TrackingPage implements OnInit {
  protected readonly trackingStore = inject(TrackingStore);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  private readonly _ahora = signal<Date>(new Date());

  /** Número de remesa digitado en el buscador de guías. */
  readonly busquedaRemesa = signal<string>('');

  /** Tipo de documento abierto en el modal de impresión desde la etiqueta. */
  readonly modalImpresion = signal<TipoDocumentoImpresion | null>(null);

  /** Lista ordenada de etapas del timeline operativo. */
  readonly etapas = ETAPAS_SEGUIMIENTO;

  /** Etiquetas legibles de cada estado logístico. */
  readonly etiquetasEstado = ETIQUETAS_ESTADO_LOGISTICO;

  /** Estado seleccionado en el panel de edición logística. */
  readonly estadoEditado = signal<EtapaSeguimiento>('Admitido');

  /** Nueva dirección de destino ingresada en el panel de edición logística. */
  readonly direccionEditada = signal<string>('');

  /** Observación operativa opcional para el cambio de estado o dirección. */
  readonly observacionEditada = signal<string>('');

  /** Marcas horarias del dial del reloj analógico. */
  readonly marcasReloj = MARCAS_RELOJ;

  /** Envío seleccionado actualmente o null si está en vista general de agencia. */
  readonly envio = this.trackingStore.envioActivo;

  /**
   * Nombre mostrado en el encabezado del widget de reloj.
   * Si hay un envío seleccionado muestra el remitente; de lo contrario el usuario de la agencia.
   */
  readonly nombreMostrar = computed<string>(() => {
    const activo = this.envio();
    if (activo) {
      return (
        this.trackingStore.detalleActivo()?.remitente?.nombreCompleto ??
        `Guía #${activo.numeroRemesa}`
      );
    }
    return this.authService.nombreUsuario() ?? 'Operador Logístico';
  });

  /** Métricas calculadas para el widget gráfico de dona y barras de progreso. */
  readonly metricasGrafico = computed(() => {
    const { totalEnvios, entregados, enProceso } = this.trackingStore.resumenAgencia();
    const total = totalEnvios > 0 ? totalEnvios : 1;

    const porcentajeEntregados = (entregados / total) * 100;
    const porcentajeEnProceso = (enProceso / total) * 100;

    const largoEntregados = (porcentajeEntregados / 100) * CIRCUNFERENCIA_DONA;
    const largoEnProceso = (porcentajeEnProceso / 100) * CIRCUNFERENCIA_DONA;

    return {
      porcentajeEntregados,
      porcentajeEnProceso,
      dasharrayEntregados: `${largoEntregados.toFixed(2)} ${CIRCUNFERENCIA_DONA.toFixed(2)}`,
      dasharrayEnProceso: `${largoEnProceso.toFixed(2)} ${CIRCUNFERENCIA_DONA.toFixed(2)}`,
      dashoffsetEnProceso: `-${largoEntregados.toFixed(2)}`
    };
  });

  /** Modo operativo del mapa según existan envíos y selección activa. */
  readonly modoMapa = computed<ModoMapaLogistico>(() => {
    if (this.trackingStore.envios().length === 0) return 'sin_envios';
    if (this.envio() === null) return 'sin_seleccion';
    return 'ruta_activa';
  });

  /** Índice numérico de la etapa actual (0 a 3). */
  readonly indiceEtapaActual = computed<number>(() => {
    const actual = this.trackingStore.etapaActiva();
    return Math.max(0, ETAPAS_SEGUIMIENTO.indexOf(actual));
  });

  /** Ángulos de rotación SVG para las manecillas del reloj analógico. */
  readonly angulosReloj = computed(() => {
    const fecha = this._ahora();
    const segundos = fecha.getSeconds();
    const minutos = fecha.getMinutes() + segundos / 60;
    const horas = (fecha.getHours() % 12) + minutos / 60;

    return {
      hora: `rotate(${(horas * 30).toFixed(2)} 100 100)`,
      minuto: `rotate(${(minutos * 6).toFixed(2)} 100 100)`,
      segundo: `rotate(${(segundos * 6).toFixed(2)} 100 100)`
    };
  });

  constructor() {
    effect((onCleanup) => {
      const timerId = setInterval(() => {
        this._ahora.set(new Date());
      }, 1000);
      onCleanup(() => clearInterval(timerId));
    });

    effect(() => {
      const detalle = this.trackingStore.detalleActivo();
      const etapa = this.trackingStore.etapaActiva();
      this.estadoEditado.set(etapa);
      this.direccionEditada.set('');
      this.observacionEditada.set(detalle?.observacionSeguimiento ?? '');
    });
  }

  /**
   * Carga las remesas registradas al inicializar la vista de rastreo.
   */
  ngOnInit(): void {
    this.trackingStore.cargarEnvios();
  }

  /**
   * Selecciona una remesa específica para inspeccionar su ruta, liquidación y seguimiento.
   */
  seleccionarEnvio(numeroRemesa: number): void {
    this.trackingStore.seleccionarRemesa(numeroRemesa);
  }

  /**
   * Limpia la remesa seleccionada para volver al panorama general de la agencia.
   */
  verPanoramaAgencia(): void {
    this.trackingStore.limpiarSeleccion();
  }

  /** Actualiza el estado seleccionado en el panel de edición. */
  onCambioEstadoEditado(evento: Event): void {
    const select = evento.target as HTMLSelectElement;
    this.estadoEditado.set(select.value as EtapaSeguimiento);
  }

  /** Actualiza la nueva dirección de destino ingresada en el panel de edición. */
  onCambioDireccionEditada(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.direccionEditada.set(input.value);
  }

  /** Actualiza la observación logística ingresada en el panel de edición. */
  onCambioObservacionEditada(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.observacionEditada.set(input.value);
  }

  /**
   * Actualiza el estado logístico y/o dirección de destino de la remesa activa en el servidor.
   */
  guardarSeguimiento(): void {
    const activo = this.envio();
    if (!activo) return;
    const nuevaDir = this.direccionEditada().trim();
    this.trackingStore.actualizarSeguimiento(
      this.estadoEditado(),
      nuevaDir || null,
      this.observacionEditada().trim() || null
    );
  }

  /**
   * Selecciona manualmente una etapa en la línea de tiempo de seguimiento.
   */
  seleccionarEtapa(etapa: EtapaSeguimiento): void {
    this.estadoEditado.set(etapa);
    this.trackingStore.establecerEtapa(etapa);
  }

  /**
   * Avanza a la siguiente etapa operativa de la remesa activa.
   */
  avanzarEtapa(): void {
    this.trackingStore.avanzarEtapa();
  }

  /**
   * Copia el número de remesa activo al portapapeles y muestra confirmación visual.
   */
  copiarRemesa(): void {
    const activo = this.envio();
    if (!activo) return;

    const texto = String(activo.numeroRemesa);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(texto).then(
        () => this.toastService.mostrar(`Remesa #${texto} copiada al portapapeles.`, 'info'),
        () => this.toastService.mostrar(`Remesa activa: #${texto}.`, 'info')
      );
      return;
    }

    this.toastService.mostrar(`Remesa activa: #${texto}.`, 'info');
  }

  /**
   * Actualiza el valor del buscador de guías.
   */
  onActualizarBusqueda(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.busquedaRemesa.set(input.value);
  }

  /**
   * Consulta en la API una guía por número de remesa al presionar Enter o el botón de búsqueda.
   */
  buscarGuia(): void {
    const valor = this.busquedaRemesa().trim();
    const numero = Number(valor);
    if (!valor || !Number.isInteger(numero) || numero <= 0) {
      this.toastService.mostrar('Ingresa un número de remesa válido para buscar.', 'info');
      return;
    }
    this.trackingStore.buscarYSeleccionarRemesa(numero);
  }

  /**
   * Abre el modal de impresión de Remesa o Factura para la guía activa.
   */
  notificarAccionDocumento(tipo: 'Remesa' | 'Factura'): void {
    const detalle = this.trackingStore.detalleActivo();
    if (!detalle) {
      const activo = this.envio();
      if (activo) {
        this.trackingStore.seleccionarRemesa(activo.numeroRemesa);
      }
      return;
    }
    this.modalImpresion.set(tipo === 'Remesa' ? 'remesa' : 'factura');
  }
}
