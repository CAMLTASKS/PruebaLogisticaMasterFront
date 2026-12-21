import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { BarcodeSvgComponent } from '../../../../../shared/ui/barcode-svg/barcode-svg.component';
import { EnvioRegistrado } from '../../../domain/models/shipment.model';

/**
 * Formato imprimible de Remesa Logística (Guía de Transporte) con código de barras,
 * datos completos de remitente, destinatario, paquete y liquidación.
 */
@Component({
  selector: 'app-printable-remesa',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, BarcodeSvgComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let item = envio();
    <article
      class="print-sheet mx-auto rounded-2xl border border-[var(--color-line)] bg-white p-6 text-[var(--color-ink)] print:border-0 print:p-0"
      [class.thermal-80]="formato() === 'thermal'"
    >
      <header class="flex items-start justify-between gap-4 border-b border-[var(--color-line)] pb-4">
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-[var(--color-brand)]">
            Inter Rapidísimo · Guía de Remesa
          </p>
          <h2 class="mt-0.5 font-[var(--font-display)] text-2xl font-extrabold tabular-nums">
            #{{ item.numeroRemesa }}
          </h2>
          <p class="text-xs text-[var(--color-muted)]">
            Emitida: {{ item.fechaCreacionUtc | date: 'dd/MM/yyyy HH:mm' }}
          </p>
        </div>
        <div class="w-40">
          <app-barcode-svg [valor]="item.numeroRemesa" [height]="36" />
        </div>
      </header>

      <div class="mt-4 grid gap-4" [class.grid-cols-1]="formato() === 'thermal'" [class.sm:grid-cols-2]="formato() === 'letter'">
        <section class="rounded-xl border border-[var(--color-line)] p-3.5">
          <p class="text-[11px] font-bold uppercase tracking-wider text-[var(--color-muted)]">
            Remitente (Origen)
          </p>
          <p class="mt-1 text-sm font-bold">{{ item.remitente.nombreCompleto }}</p>
          <p class="text-xs text-[var(--color-muted)]">
            {{ item.remitente.tipoDocumento }} {{ item.remitente.numeroDocumento }} · Tel: {{ item.remitente.telefono }}
          </p>
          <p class="mt-1 text-xs font-semibold">
            {{ item.remitente.nombreCiudad }} — {{ item.remitente.direccion }}
          </p>
        </section>

        <section class="rounded-xl border border-[var(--color-line)] p-3.5">
          <p class="text-[11px] font-bold uppercase tracking-wider text-[var(--color-muted)]">
            Destinatario (Destino)
          </p>
          <p class="mt-1 text-sm font-bold">{{ item.destinatario.nombreCompleto }}</p>
          <p class="text-xs text-[var(--color-muted)]">
            {{ item.destinatario.tipoDocumento }} {{ item.destinatario.numeroDocumento }} · Tel: {{ item.destinatario.telefono }}
          </p>
          <p class="mt-1 text-xs font-semibold">
            {{ item.destinatario.nombreCiudad }} — {{ item.destinatario.direccion }}
          </p>
        </section>
      </div>

      <section class="mt-4 rounded-xl bg-[var(--color-canvas)] p-3.5 text-xs">
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <span class="block text-[var(--color-muted)]">Dimensiones (L×A×H)</span>
            <strong class="tabular-nums">
              {{ item.largoM | number: '1.2-2' }} × {{ item.anchoM | number: '1.2-2' }} × {{ item.altoM | number: '1.2-2' }} m
            </strong>
          </div>
          <div>
            <span class="block text-[var(--color-muted)]">Volumen</span>
            <strong class="tabular-nums">{{ item.volumenM3 | number: '1.3-3' }} m³</strong>
          </div>
          <div>
            <span class="block text-[var(--color-muted)]">Peso</span>
            <strong class="tabular-nums">{{ item.pesoKg | number: '1.2-2' }} kg</strong>
          </div>
          <div>
            <span class="block text-[var(--color-muted)]">Valor declarado</span>
            <strong class="tabular-nums">
              {{ item.valorDeclaradoCop | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}
            </strong>
          </div>
        </div>
      </section>

      <footer class="mt-4 flex items-center justify-between border-t border-dashed border-[var(--color-line)] pt-3 text-sm">
        <span class="font-semibold text-[var(--color-muted)]">Total flete e impuestos</span>
        <span class="font-[var(--font-display)] text-lg font-extrabold tabular-nums">
          {{ item.liquidacion.totalCop | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}
        </span>
      </footer>
    </article>
  `
})
export class PrintableRemesaComponent {
  /** Envío completo registrado a imprimir como guía de remesa. */
  readonly envio = input.required<EnvioRegistrado>();

  /** Formato de salida visual: hoja carta o tirilla térmica de 80 mm. */
  readonly formato = input<'letter' | 'thermal'>('letter');
}
