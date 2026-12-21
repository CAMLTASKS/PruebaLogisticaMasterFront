import { CurrencyPipe, DatePipe, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EnvioRegistrado } from '../../../domain/models/shipment.model';

/**
 * Formato imprimible de Factura de Venta emitida SIEMPRE a nombre del remitente,
 * discriminando valor bruto, recargo por valor declarado, subtotal, IVA y total.
 */
@Component({
  selector: 'app-printable-invoice',
  imports: [CurrencyPipe, DatePipe, PercentPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let item = envio();
    @let fac = item.factura;
    <article
      class="print-sheet mx-auto rounded-2xl border border-[var(--color-line)] bg-white p-6 text-[var(--color-ink)] print:border-0 print:p-0"
      [class.thermal-80]="formato() === 'thermal'"
    >
      <header class="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-line)] pb-4">
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-[var(--color-brand)]">
            Factura de Venta · Servicio Postal y Carga
          </p>
          <h2 class="mt-0.5 font-[var(--font-display)] text-2xl font-extrabold tabular-nums">
            {{ fac.numeroFactura }}
          </h2>
          <p class="text-xs text-[var(--color-muted)]">
            Remesa asociada #{{ item.numeroRemesa }} · {{ fac.fechaEmisionUtc | date: 'dd/MM/yyyy HH:mm' }}
          </p>
        </div>
        <span class="rounded-full bg-[var(--color-success-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-success)]">
          Titular: Remitente
        </span>
      </header>

      <section class="mt-4 rounded-xl border border-[var(--color-line)] p-4">
        <p class="text-[11px] font-bold uppercase tracking-wider text-[var(--color-muted)]">
          Facturado a nombre de (Remitente)
        </p>
        <p class="mt-1 text-base font-bold">{{ fac.nombreCompletoPagador }}</p>
        <p class="text-xs text-[var(--color-muted)]">
          {{ fac.tipoDocumentoPagador }} {{ fac.numeroDocumentoPagador }} · Tel: {{ fac.telefonoPagador }}
        </p>
        <p class="mt-0.5 text-xs font-semibold">
          {{ fac.nombreCiudadPagador }} — {{ fac.direccionPagador }}
        </p>
      </section>

      <table class="mt-4 w-full border-collapse text-xs">
        <thead>
          <tr class="border-b border-[var(--color-line)] text-left text-[var(--color-muted)]">
            <th class="py-2 font-semibold">Concepto</th>
            <th class="py-2 text-right font-semibold">Valor (COP)</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[var(--color-line)] tabular-nums">
          <tr>
            <td class="py-2.5">Valor bruto por peso ({{ item.pesoKg }} kg)</td>
            <td class="py-2.5 text-right font-medium">
              {{ fac.valorBrutoCop | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}
            </td>
          </tr>
          <tr>
            <td class="py-2.5">
              Cargo por valor declarado ({{ item.liquidacion.tasaRecargo | percent: '1.1-1' }})
            </td>
            <td class="py-2.5 text-right font-medium">
              {{ fac.cargoValorDeclaradoCop | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}
            </td>
          </tr>
          <tr>
            <td class="py-2.5 font-semibold">Subtotal liquidado</td>
            <td class="py-2.5 text-right font-semibold">
              {{ fac.subtotalCop | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}
            </td>
          </tr>
          <tr>
            <td class="py-2.5">IVA ({{ item.liquidacion.tasaIva | percent: '1.0-0' }})</td>
            <td class="py-2.5 text-right font-medium">
              {{ fac.valorIvaCop | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr class="border-t-2 border-[var(--color-ink)] text-sm font-extrabold tabular-nums">
            <td class="pt-3">TOTAL A PAGAR (COP)</td>
            <td class="pt-3 text-right">
              {{ fac.valorTotalCop | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}
            </td>
          </tr>
        </tfoot>
      </table>
    </article>
  `
})
export class PrintableInvoiceComponent {
  /** Envío completo cuya factura asociada se emitirá a nombre del remitente. */
  readonly envio = input.required<EnvioRegistrado>();

  /** Formato de salida visual: hoja carta o tirilla térmica de 80 mm. */
  readonly formato = input<'letter' | 'thermal'>('letter');
}
