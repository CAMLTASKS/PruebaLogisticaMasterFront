import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { EnvioRegistrado } from '../../../domains/shipments/domain/models/shipment.model';
import { PrintableInvoiceComponent } from '../../../domains/shipments/presentation/components/printable-invoice/printable-invoice.component';
import { PrintableRemesaComponent } from '../../../domains/shipments/presentation/components/printable-remesa/printable-remesa.component';
import { AppIconComponent } from '../icon/icon.component';

/** Tipo de documento soportado en el modal de impresión. */
export type TipoDocumentoImpresion = 'remesa' | 'factura';

/**
 * Modal reutilizable de previsualización e impresión (Carta / Tirilla 80mm)
 * para Remesas Logísticas y Facturas de Venta.
 */
@Component({
  selector: 'app-print-dialog-modal',
  imports: [PrintableRemesaComponent, PrintableInvoiceComponent, AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px] print:static print:block print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
    >
      <div
        class="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[20px] bg-[var(--color-surface)] p-6 shadow-2xl print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:bg-white print:p-0 print:shadow-none"
      >
        <div class="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] pb-4 print:hidden">
          <div>
            <h3 class="font-[var(--font-display)] text-lg font-bold text-[var(--color-ink)]">
              {{ tipo() === 'remesa' ? 'Previsualización de Remesa' : 'Previsualización de Factura' }}
            </h3>
            <p class="text-xs text-[var(--color-muted)]">
              Guía #{{ envio().numeroRemesa }} · Optimizado para impresión Carta o Térmica 80mm
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex rounded-full border border-[var(--color-line)] bg-[var(--color-canvas)] p-0.5 text-xs">
              <button
                type="button"
                (click)="formato.set('letter')"
                class="cursor-pointer rounded-full px-3 py-1 font-semibold transition"
                [class.bg-white]="formato() === 'letter'"
                [class.text-[var(--color-ink)]]="formato() === 'letter'"
                [class.text-[var(--color-muted)]]="formato() !== 'letter'"
              >
                Carta
              </button>
              <button
                type="button"
                (click)="formato.set('thermal')"
                class="cursor-pointer rounded-full px-3 py-1 font-semibold transition"
                [class.bg-white]="formato() === 'thermal'"
                [class.text-[var(--color-ink)]]="formato() === 'thermal'"
                [class.text-[var(--color-muted)]]="formato() !== 'thermal'"
              >
                Térmica 80mm
              </button>
            </div>

            <button
              type="button"
              (click)="imprimir()"
              class="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--color-brand)] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--color-brand-dark)]"
            >
              <app-icon name="print" [size]="14" />
              Imprimir
            </button>

            <button
              type="button"
              (click)="cerrar.emit()"
              aria-label="Cerrar modal de impresión"
              class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--color-line)] text-[var(--color-muted)] transition hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
            >
              <app-icon name="close" [size]="14" />
            </button>
          </div>
        </div>

        @if (tipo() === 'remesa') {
          <app-printable-remesa [envio]="envio()" [formato]="formato()" />
        } @else {
          <app-printable-invoice [envio]="envio()" [formato]="formato()" />
        }
      </div>
    </div>
  `
})
export class PrintDialogModalComponent {
  /** Envío completo a renderizar en el comprobante. */
  readonly envio = input.required<EnvioRegistrado>();

  /** Tipo de documento a imprimir: remesa o factura. */
  readonly tipo = input.required<TipoDocumentoImpresion>();

  /** Evento emitido al cerrar el modal. */
  readonly cerrar = output<void>();

  /** Formato de impresión seleccionado por el operador. */
  readonly formato = signal<'letter' | 'thermal'>('letter');

  /** Dispara el diálogo nativo de impresión del navegador. */
  imprimir(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }
}
