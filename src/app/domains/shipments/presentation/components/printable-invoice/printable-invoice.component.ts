import { CurrencyPipe, DatePipe, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { BarcodeSvgComponent } from '../../../../../shared/ui/barcode-svg/barcode-svg.component';
import { EnvioRegistrado } from '../../../domain/models/shipment.model';

/**
 * Formato imprimible de Factura Comercial de Venta emitida SIEMPRE a nombre del remitente,
 * con membrete empresarial, datos fiscales, detalle de ítems, discriminación de IVA y totales.
 */
@Component({
  selector: 'app-printable-invoice',
  imports: [CurrencyPipe, DatePipe, PercentPipe, BarcodeSvgComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let item = envio();
    @let fac = item.factura;
    <article
      class="print-sheet mx-auto rounded-2xl border border-[var(--color-line)] bg-white p-7 text-[var(--color-ink)] print:border-0 print:p-0"
      [class.thermal-80]="formato() === 'thermal'"
    >
      <!-- Membrete Empresarial -->
      <header class="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[var(--color-ink)] pb-5">
        <div>
          <p class="font-[var(--font-display)] text-lg font-extrabold tracking-tight text-[var(--color-ink)]">
            INTER RAPIDÍSIMO S.A.
          </p>
          <p class="text-[11px] font-semibold text-[var(--color-muted)]">
            NIT: 800.251.569-7 · Responsable de IVA · Gran Contribuyente
          </p>
          <p class="text-[11px] text-[var(--color-muted)]">
            Carrera 30 # 7-45, Bogotá D.C. · Res. DIAN 18764000012345
          </p>
        </div>

        <div class="rounded-xl border border-[var(--color-ink)] bg-[var(--color-canvas)] px-4 py-2.5 text-right">
          <span class="block text-[10px] font-bold uppercase tracking-wider text-[var(--color-brand)]">
            Factura de Venta
          </span>
          <span class="block font-[var(--font-display)] text-xl font-extrabold tabular-nums">
            {{ fac.numeroFactura }}
          </span>
          <span class="block text-[11px] text-[var(--color-muted)]">
            {{ fac.fechaEmisionUtc | date: 'dd/MM/yyyy HH:mm' }}
          </span>
        </div>
      </header>

      <!-- Datos del Adquiriente (SIEMPRE el Remitente) y Metadatos -->
      <div class="mt-4 grid gap-4" [class.grid-cols-1]="formato() === 'thermal'" [class.sm:grid-cols-3]="formato() === 'letter'">
        <section class="rounded-xl border border-[var(--color-line)] p-4 sm:col-span-2">
          <div class="flex items-center justify-between gap-2">
            <p class="text-[10px] font-bold uppercase tracking-wider text-[var(--color-muted)]">
              Facturado a (Titular: Remitente)
            </p>
            <span class="rounded-full bg-[var(--color-success-soft)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--color-success)]">
              Titular verificado
            </span>
          </div>
          <p class="mt-1.5 text-base font-extrabold text-[var(--color-ink)]">{{ fac.nombreCompletoPagador }}</p>
          <p class="text-xs text-[var(--color-muted)]">
            Identificación: {{ fac.tipoDocumentoPagador }} {{ fac.numeroDocumentoPagador }} · Tel: {{ fac.telefonoPagador }}
          </p>
          <p class="mt-0.5 text-xs font-semibold">
            {{ fac.nombreCiudadPagador }} — {{ fac.direccionPagador }}
          </p>
        </section>

        <section class="flex flex-col justify-between rounded-xl bg-[var(--color-canvas)] p-4 text-xs">
          <div>
            <span class="block text-[10px] font-bold uppercase text-[var(--color-muted)]">Condición de pago</span>
            <strong class="text-sm">Contado · Efectivo / POS</strong>
          </div>
          <div class="mt-2">
            <span class="block text-[10px] font-bold uppercase text-[var(--color-muted)]">Remesa asociada</span>
            <strong class="font-mono text-sm">#{{ item.numeroRemesa }}</strong>
          </div>
        </section>
      </div>

      <!-- Detalle Comercial de Ítems -->
      <table class="mt-5 w-full border-collapse text-xs">
        <thead>
          <tr class="border-y border-[var(--color-ink)] bg-[var(--color-canvas)] text-left text-[11px] uppercase tracking-wider text-[var(--color-muted)]">
            <th class="px-2 py-2.5 font-bold">Cód.</th>
            <th class="px-2 py-2.5 font-bold">Descripción del servicio</th>
            <th class="px-2 py-2.5 text-center font-bold">Cant.</th>
            <th class="px-2 py-2.5 text-right font-bold">Valor Unit.</th>
            <th class="px-2 py-2.5 text-right font-bold">Subtotal</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[var(--color-line)] tabular-nums">
          <tr>
            <td class="px-2 py-3 font-mono text-[var(--color-muted)]">LOG-01</td>
            <td class="px-2 py-3">
              <strong class="block text-[var(--color-ink)]">Servicio de transporte de paquetería nacional</strong>
              <span class="text-[11px] text-[var(--color-muted)]">
                Ruta {{ item.remitente.nombreCiudad }} → {{ item.destinatario.nombreCiudad }} · Peso {{ item.pesoKg }} kg · Vol {{ item.volumenM3 }} m³
              </span>
            </td>
            <td class="px-2 py-3 text-center">1</td>
            <td class="px-2 py-3 text-right">
              {{ fac.valorBrutoCop | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}
            </td>
            <td class="px-2 py-3 text-right font-semibold">
              {{ fac.valorBrutoCop | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}
            </td>
          </tr>
          <tr>
            <td class="px-2 py-3 font-mono text-[var(--color-muted)]">SEG-02</td>
            <td class="px-2 py-3">
              <strong class="block text-[var(--color-ink)]">Seguro / Cargo por valor declarado</strong>
              <span class="text-[11px] text-[var(--color-muted)]">
                Tasa {{ item.liquidacion.tasaRecargo | percent: '1.1-1' }} sobre valor bruto (Decl: {{ item.valorDeclaradoCop | currency: 'COP' : 'symbol-narrow' : '1.0-0' }})
              </span>
            </td>
            <td class="px-2 py-3 text-center">1</td>
            <td class="px-2 py-3 text-right">
              {{ fac.cargoValorDeclaradoCop | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}
            </td>
            <td class="px-2 py-3 text-right font-semibold">
              {{ fac.cargoValorDeclaradoCop | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Resumen Tributario y Código de Barras -->
      <div class="mt-5 grid gap-5 border-t border-[var(--color-line)] pt-4 sm:grid-cols-2">
        <div class="flex flex-col justify-between">
          <div class="rounded-xl border border-[var(--color-line)] p-2.5">
            <app-barcode-svg [valor]="item.numeroRemesa" [height]="32" [mostrarTexto]="true" />
          </div>
          <p class="mt-2 text-[10px] leading-relaxed text-[var(--color-muted)]">
            Esta factura de venta se asimila en todos sus efectos legales a una letra de cambio (Art. 774 C.Co).
            Emitida exclusivamente a nombre del remitente.
          </p>
        </div>

        <dl class="space-y-2 rounded-xl bg-[var(--color-canvas)] p-4 text-xs tabular-nums">
          <div class="flex justify-between">
            <dt class="text-[var(--color-muted)]">Subtotal gravable</dt>
            <dd class="font-semibold">{{ fac.subtotalCop | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-[var(--color-muted)]">IVA ({{ item.liquidacion.tasaIva | percent: '1.0-0' }})</dt>
            <dd class="font-semibold">{{ fac.valorIvaCop | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}</dd>
          </div>
          <div class="flex items-baseline justify-between border-t-2 border-[var(--color-ink)] pt-2.5">
            <dt class="font-[var(--font-display)] text-sm font-extrabold">TOTAL FACTURA (COP)</dt>
            <dd class="font-[var(--font-display)] text-xl font-extrabold text-[var(--color-brand)]">
              {{ fac.valorTotalCop | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}
            </dd>
          </div>
        </dl>
      </div>
    </article>
  `
})
export class PrintableInvoiceComponent {
  /** Envío completo cuya factura asociada se emitirá a nombre del remitente. */
  readonly envio = input.required<EnvioRegistrado>();

  /** Formato de salida visual: hoja carta o tirilla térmica de 80 mm. */
  readonly formato = input<'letter' | 'thermal'>('letter');
}
