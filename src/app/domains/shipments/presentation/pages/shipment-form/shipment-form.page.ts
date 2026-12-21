import { CurrencyPipe, DecimalPipe, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../../../../core/services/toast.service';
import { StrictInputDirective } from '../../../../../shared/directives/strict-input.directive';
import { BarcodeSvgComponent } from '../../../../../shared/ui/barcode-svg/barcode-svg.component';
import { OperationalAlertModalComponent } from '../../../../../shared/ui/operational-alert-modal/operational-alert-modal.component';
import { PackageSizePreviewComponent } from '../../components/package-size-preview/package-size-preview.component';
import {
  PrintDialogModalComponent,
  TipoDocumentoImpresion
} from '../../../../../shared/ui/print-dialog-modal/print-dialog-modal.component';
import { ShipmentStore } from '../../../application/shipment.store';
import {
  CrearEnvioSolicitud,
  TIPOS_DOCUMENTO,
  TipoDocumento
} from '../../../domain/models/pricing-config.model';

function mayorACeroValidator(control: AbstractControl): ValidationErrors | null {
  const texto = String(control.value ?? '').replace(',', '.').trim();
  if (!texto) return null;
  const numero = Number(texto);
  return Number.isFinite(numero) && numero > 0 ? null : { mayorACero: true };
}

/**
 * Página de admisión y liquidación reactiva de envíos (+ Nuevo Envío, HU-02, HU-03 y HU-04).
 * Aplica validaciones estrictas de teclado y formulario, pre-cálculo en tiempo real,
 * widget de límites operativos, modal de restricción y emisión de Remesa/Factura.
 */
@Component({
  selector: 'app-shipment-form-page',
  imports: [
    CurrencyPipe,
    DecimalPipe,
    PercentPipe,
    ReactiveFormsModule,
    RouterLink,
    StrictInputDirective,
    BarcodeSvgComponent,
    PrintDialogModalComponent,
    OperationalAlertModalComponent,
    PackageSizePreviewComponent
  ],
  templateUrl: './shipment-form.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ShipmentFormPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastService = inject(ToastService);
  protected readonly shipmentStore = inject(ShipmentStore);

  /** Tipos de documento disponibles en el formulario. */
  readonly tiposDocumento = TIPOS_DOCUMENTO;

  /** Tipo de documento seleccionado para el modal de impresión post-venta. */
  readonly modalImpresion = signal<TipoDocumentoImpresion | null>(null);

  /** Nombres de ciudades seleccionados para la vista previa de ruta en el widget. */
  readonly ciudadOrigenCodigo = signal<string>('11001');
  readonly ciudadDestinoCodigo = signal<string>('05001');

  /** Formulario reactivo tipado con reglas de obligatoriedad para remitente, destinatario y paquete. */
  readonly formulario = this.fb.nonNullable.group({
    remitente: this.fb.nonNullable.group({
      tipoDocumento: ['CC' as TipoDocumento, Validators.required],
      numeroDocumento: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(20)]],
      primerNombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
      segundoNombre: ['', [Validators.maxLength(50)]],
      primerApellido: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
      segundoApellido: ['', [Validators.maxLength(50)]],
      codigoCiudad: ['11001', Validators.required],
      direccion: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(150)]],
      telefono: ['', [Validators.required, Validators.minLength(7), Validators.maxLength(15)]]
    }),
    destinatario: this.fb.nonNullable.group({
      tipoDocumento: ['CC' as TipoDocumento, Validators.required],
      numeroDocumento: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(20)]],
      primerNombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
      segundoNombre: ['', [Validators.maxLength(50)]],
      primerApellido: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
      segundoApellido: ['', [Validators.maxLength(50)]],
      codigoCiudad: ['05001', Validators.required],
      direccion: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(150)]],
      telefono: ['', [Validators.required, Validators.minLength(7), Validators.maxLength(15)]]
    }),
    paquete: this.fb.nonNullable.group({
      largoM: ['', [Validators.required, mayorACeroValidator]],
      anchoM: ['', [Validators.required, mayorACeroValidator]],
      altoM: ['', [Validators.required, mayorACeroValidator]],
      pesoKg: ['', [Validators.required, mayorACeroValidator]],
      valorDeclaradoCop: ['', [Validators.required, mayorACeroValidator]]
    })
  });

  /** Nombre legible de la ciudad de origen seleccionada. */
  readonly nombreCiudadOrigen = computed<string>(() => {
    const code = this.ciudadOrigenCodigo();
    return this.shipmentStore.ciudades().find((c) => c.codigo === code)?.nombre ?? 'Bogotá, D.C.';
  });

  /** Nombre legible de la ciudad de destino seleccionada. */
  readonly nombreCiudadDestino = computed<string>(() => {
    const code = this.ciudadDestinoCodigo();
    return this.shipmentStore.ciudades().find((c) => c.codigo === code)?.nombre ?? 'Medellín';
  });

  /** Indica si la admisión está bloqueada por límites o envío en curso. */
  readonly formularioBloqueado = computed<boolean>(
    () =>
      this.shipmentStore.enviando() ||
      this.shipmentStore.volumenExcedido() ||
      this.shipmentStore.valorDeclaradoExcedido() ||
      this.shipmentStore.configuracion() === null
  );

  /**
   * Carga el catálogo de ciudades y la configuración tarifaria viva al abrir la vista.
   */
  ngOnInit(): void {
    this.shipmentStore.reiniciarAdmision();
    this.shipmentStore.cargarCatalogosYConfiguracion();
    this.formulario.controls.paquete.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.sincronizarPaquete());
  }

  /**
   * Depura el número de documento si cambia de Pasaporte a un tipo estrictamente numérico.
   */
  alCambiarTipoDocumento(grupo: 'remitente' | 'destinatario'): void {
    const formGroup = this.formulario.controls[grupo];
    if (formGroup.controls.tipoDocumento.value !== 'Pasaporte') {
      const soloDigitos = formGroup.controls.numeroDocumento.value.replace(/\D+/g, '');
      if (soloDigitos !== formGroup.controls.numeroDocumento.value) {
        formGroup.controls.numeroDocumento.setValue(soloDigitos);
      }
    }
  }

  /**
   * Actualiza las ciudades mostradas en el resumen de corredor del widget.
   */
  sincronizarCiudades(): void {
    this.ciudadOrigenCodigo.set(this.formulario.controls.remitente.controls.codigoCiudad.value);
    this.ciudadDestinoCodigo.set(this.formulario.controls.destinatario.controls.codigoCiudad.value);
  }

  /**
   * Sincroniza las dimensiones, peso y valor declarado con las Signals del ShipmentStore.
   */
  sincronizarPaquete(): void {
    const raw = this.formulario.controls.paquete.getRawValue();
    this.shipmentStore.actualizarDimensionesYValor({
      largoM: this.parsearNumero(raw.largoM),
      anchoM: this.parsearNumero(raw.anchoM),
      altoM: this.parsearNumero(raw.altoM),
      pesoKg: this.parsearNumero(raw.pesoKg),
      valorDeclaradoCop: this.parsearNumero(raw.valorDeclaradoCop)
    });
  }

  /**
   * Indica si un campo específico ha sido tocado y presenta error de validación.
   */
  esCampoInvalido(grupo: 'remitente' | 'destinatario' | 'paquete', campo: string): boolean {
    const ctrl = this.formulario.get(`${grupo}.${campo}`);
    return Boolean(ctrl && ctrl.invalid && (ctrl.touched || ctrl.dirty));
  }

  /**
   * Retorna el mensaje de validación amigable para un campo inválido.
   */
  obtenerMensajeError(grupo: 'remitente' | 'destinatario' | 'paquete', campo: string): string {
    const ctrl = this.formulario.get(`${grupo}.${campo}`);
    if (!ctrl || !ctrl.errors) return '';
    if (ctrl.errors['required']) return 'Campo obligatorio.';
    if (ctrl.errors['mayorACero']) return 'Debe ser mayor a 0.';
    if (ctrl.errors['minlength']) {
      const reqLen = (ctrl.errors['minlength'] as { requiredLength: number }).requiredLength;
      return `Mínimo ${reqLen} caracteres.`;
    }
    return 'Valor inválido.';
  }

  /**
   * Envía la solicitud de admisión al backend si todas las validaciones locales pasan.
   */
  confirmarEnvio(): void {
    this.sincronizarPaquete();
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.toastService.mostrar(
        'Completa los campos obligatorios resaltados antes de emitir la remesa.',
        'error'
      );
      return;
    }

    if (this.shipmentStore.volumenExcedido() || this.shipmentStore.valorDeclaradoExcedido()) {
      return;
    }

    const v = this.formulario.getRawValue();
    const solicitud: CrearEnvioSolicitud = {
      remitente: {
        ...v.remitente,
        segundoNombre: v.remitente.segundoNombre.trim() || null,
        segundoApellido: v.remitente.segundoApellido.trim() || null
      },
      destinatario: {
        ...v.destinatario,
        segundoNombre: v.destinatario.segundoNombre.trim() || null,
        segundoApellido: v.destinatario.segundoApellido.trim() || null
      },
      largoM: this.parsearNumero(v.paquete.largoM),
      anchoM: this.parsearNumero(v.paquete.anchoM),
      altoM: this.parsearNumero(v.paquete.altoM),
      pesoKg: this.parsearNumero(v.paquete.pesoKg),
      valorDeclaradoCop: this.parsearNumero(v.paquete.valorDeclaradoCop)
    };

    this.shipmentStore.registrarEnvio(solicitud);
  }

  /**
   * Prepara un nuevo formulario limpio tras confirmar una remesa.
   */
  iniciarNuevoEnvio(): void {
    this.shipmentStore.reiniciarAdmision();
    this.ciudadOrigenCodigo.set('11001');
    this.ciudadDestinoCodigo.set('05001');
    this.formulario.reset({
      remitente: {
        tipoDocumento: 'CC',
        numeroDocumento: '',
        primerNombre: '',
        segundoNombre: '',
        primerApellido: '',
        segundoApellido: '',
        codigoCiudad: '11001',
        direccion: '',
        telefono: ''
      },
      destinatario: {
        tipoDocumento: 'CC',
        numeroDocumento: '',
        primerNombre: '',
        segundoNombre: '',
        primerApellido: '',
        segundoApellido: '',
        codigoCiudad: '05001',
        direccion: '',
        telefono: ''
      },
      paquete: {
        largoM: '',
        anchoM: '',
        altoM: '',
        pesoKg: '',
        valorDeclaradoCop: ''
      }
    });
  }

  private parsearNumero(valor: string): number {
    const limpio = String(valor ?? '').replace(',', '.').trim();
    const parsed = Number(limpio);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }
}
