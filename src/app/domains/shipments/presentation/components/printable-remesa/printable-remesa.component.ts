import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { BarcodeSvgComponent } from '../../../../../shared/ui/barcode-svg/barcode-svg.component';
import { EnvioRegistrado } from '../../../domain/models/shipment.model';

/**
 * Formato imprimible compacto en etiqueta cuadrada para la Guía de Remesa,
 * incluyendo datos completos de origen/destino, paquete y código de barras Code 128B.
 */
@Component({
  selector: 'app-printable-remesa',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, BarcodeSvgComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let item = envio();
    <article
      class="print-sheet remesa-square-sheet mx-auto flex w-full max-w-[360px] flex-col justify-between rounded-2xl border-2 border-[var(--color-ink)] bg-white p-4 text-[var(--color-ink)] print:rounded-none print:border-[var(--color-ink)]"
      [class.thermal-80]="formato() === 'thermal'"
    >
      <!-- Cabecera compacta -->
      <header class="flex items-start justify-between gap-2 border-b border-[var(--color-ink)] pb-2.5">
        <div>
          <span class="inline-block rounded bg-[var(--color-brand)] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
            Inter Rapidísimo
          </span>
          <h2 class="mt-1 font-[var(--font-display)] text-lg font-extrabold leading-tight tabular-nums">
            GUÍA #{{ item.numeroRemesa }}
          </h2>
        </div>
        <div class="text-right text-[10px] leading-tight text-[var(--color-muted)]">
          <span class="block font-bold text-[var(--color-ink)]">Terrestre</span>
          <span>{{ item.fechaCreacionUtc | date: 'dd/MM/yy HH:mm' }}</span>
        </div>
      </header>

      <!-- Corredor -->
      <div class="my-2.5 flex items-center justify-between rounded-lg bg-[var(--color-ink)] px-3 py-1.5 text-[11px] text-white">
        <strong class="truncate">{{ item.remitente.nombreCiudad }}</strong>
        <span class="px-1.5 text-[#9DB8E6]">→</span>
        <strong class="truncate text-right">{{ item.destinatario.nombreCiudad }}</strong>
      </div>

      <!-- Remitente y Destinatario en cuadrado compacto -->
      <div class="grid grid-cols-2 gap-2 text-[10px] leading-snug">
        <section class="rounded-lg border border-[var(--color-line)] p-2">
          <span class="block text-[9px] font-bold uppercase text-[var(--color-brand)]">Remitente</span>
          <strong class="block truncate text-[11px]">{{ item.remitente.nombreCompleto }}</strong>
          <span class="block text-[var(--color-muted)]">
            {{ item.remitente.tipoDocumento }} {{ item.remitente.numeroDocumento }}
          </span>
          <span class="block truncate text-[var(--color-muted)]">{{ item.remitente.direccion }}</span>
          <span class="block text-[var(--color-muted)]">Tel: {{ item.remitente.telefono }}</span>
        </section>

        <section class="rounded-lg border border-[var(--color-line)] p-2">
          <span class="block text-[9px] font-bold uppercase text-[var(--color-brand)]">Destinatario</span>
          <strong class="block truncate text-[11px]">{{ item.destinatario.nombreCompleto }}</strong>
          <span class="block text-[var(--color-muted)]">
            {{ item.destinatario.tipoDocumento }} {{ item.destinatario.numeroDocumento }}
          </span>
          <span class="block truncate text-[var(--color-muted)]">{{ item.destinatario.direccion }}</span>
          <span class="block text-[var(--color-muted)]">Tel: {{ item.destinatario.telefono }}</span>
        </section>
      </div>

      <!-- Especificaciones y Total -->
      <section class="my-2.5 grid grid-cols-4 gap-1.5 rounded-lg bg-[var(--color-canvas)] p-2 text-center text-[10px] tabular-nums">
        <div>
          <span class="block text-[9px] text-[var(--color-muted)]">Peso</span>
          <strong>{{ item.pesoKg | number: '1.1-2' }} kg</strong>
        </div>
        <div>
          <span class="block text-[9px] text-[var(--color-muted)]">Volumen</span>
          <strong>{{ item.volumenM3 | number: '1.3-3' }} m³</strong>
        </div>
        <div>
          <span class="block text-[9px] text-[var(--color-muted)]">Declarado</span>
          <strong>{{ item.valorDeclaradoCop | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}</strong>
        </div>
        <div>
          <span class="block text-[9px] text-[var(--color-muted)]">Total</span>
          <strong class="text-[var(--color-brand)]">
            {{ item.liquidacion.totalCop | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}
          </strong>
        </div>
      </section>

      <!-- Código de Barras y Recibido -->
      <footer class="border-t border-dashed border-[var(--color-line)] pt-2">
        <app-barcode-svg [valor]="item.numeroRemesa" [height]="36" [mostrarTexto]="true" />
        <p class="mt-2 border-t border-[var(--color-line)] pt-1 text-center text-[9px] text-[var(--color-muted)]">
          Firma recibido / C.C. / Fecha y hora · Factura {{ item.factura.numeroFactura }}
        </p>
      </footer>
    </article>
  `
})
export class PrintableRemesaComponent {
  /** Envío completo registrado a imprimir como etiqueta cuadrada de remesa. */
  readonly envio = input.required<EnvioRegistrado>();

  /** Formato de salida visual: etiqueta estándar o tirilla térmica de 80 mm. */
  readonly formato = input<'letter' | 'thermal'>('letter');
}
