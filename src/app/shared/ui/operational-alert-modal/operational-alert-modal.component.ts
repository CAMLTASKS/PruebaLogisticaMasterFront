import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { AlertaRestriccionOperativa } from '../../../domains/shipments/application/shipment.store';
import { AppIconComponent } from '../icon/icon.component';

/**
 * Modal editorial de advertencia operativa para informar al usuario cuando
 * las dimensiones (volumen) o el valor declarado superan los límites parametrizados.
 */
@Component({
  selector: 'app-operational-alert-modal',
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let info = alerta();
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="alertdialog"
      aria-modal="true"
      [attr.aria-labelledby]="'alerta-titulo-' + info.codigo"
    >
      <div
        class="w-full max-w-md rounded-[20px] border border-[var(--color-line)] bg-[var(--color-surface)] p-7 shadow-2xl"
      >
        <div class="flex items-start justify-between gap-3">
          <span
            class="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-danger-soft)] px-3 py-1 text-xs font-bold text-[var(--color-danger)]"
          >
            <span class="h-2 w-2 rounded-full bg-[var(--color-danger)]"></span>
            Restricción operativa
          </span>

          <button
            type="button"
            (click)="cerrar.emit()"
            aria-label="Cerrar alerta"
            class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--color-line)] text-[var(--color-muted)] transition hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
          >
            <app-icon name="close" [size]="14" />
          </button>
        </div>

        <h3
          [id]="'alerta-titulo-' + info.codigo"
          class="mt-4 font-[var(--font-display)] text-xl font-extrabold text-[var(--color-ink)]"
        >
          {{ info.titulo }}
        </h3>

        <p class="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
          {{ info.detalle }}
        </p>

        <div class="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-[var(--color-line)] bg-[var(--color-canvas)] p-4 text-xs">
          <div>
            <span class="block font-semibold text-[var(--color-muted)]">Calculado actual</span>
            <strong class="mt-1 block text-sm font-extrabold tabular-nums text-[var(--color-danger)]">
              {{ info.valorActualTexto }}
            </strong>
          </div>
          <div>
            <span class="block font-semibold text-[var(--color-muted)]">Máximo permitido</span>
            <strong class="mt-1 block text-sm font-extrabold tabular-nums text-[var(--color-ink)]">
              {{ info.limitePermitidoTexto }}
            </strong>
          </div>
        </div>

        <div class="mt-4 rounded-xl border border-[var(--color-line)] bg-white p-3.5 text-xs leading-relaxed text-[var(--color-muted)]">
          <strong class="text-[var(--color-ink)]">Sugerencia operativa:</strong>
          {{ info.recomendacion }}
        </div>

        <div class="mt-6 flex justify-end">
          <button
            type="button"
            (click)="cerrar.emit()"
            class="w-full cursor-pointer rounded-full bg-[var(--color-ink)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Entendido, ajustar datos
          </button>
        </div>
      </div>
    </div>
  `
})
export class OperationalAlertModalComponent {
  /** Datos de la restricción operativa detectada. */
  readonly alerta = input.required<AlertaRestriccionOperativa>();

  /** Evento emitido cuando el operador confirma y cierra el modal. */
  readonly cerrar = output<void>();
}
