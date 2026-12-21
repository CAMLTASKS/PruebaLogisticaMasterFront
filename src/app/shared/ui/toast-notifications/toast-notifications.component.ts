import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import { AppIconComponent } from '../icon/icon.component';

/**
 * Pila global de notificaciones flotantes ubicada en la parte superior central,
 * con estilos unificados de alerta, error, éxito e información basados en Signals.
 */
@Component({
  selector: 'app-toast-notifications',
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="toast-stack no-print pointer-events-none fixed top-5 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-2.5 px-4"
      aria-live="polite"
    >
      @for (toast of toastService.mensajes(); track toast.id) {
        <div
          role="status"
          class="animate-toast-in pointer-events-auto flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-[13px] font-semibold shadow-xl backdrop-blur-sm"
          [class.border-[#B9E2CE]]="toast.tipo === 'success'"
          [class.bg-[var(--color-success-soft)]]="toast.tipo === 'success'"
          [class.text-[var(--color-success)]]="toast.tipo === 'success'"
          [class.border-[#EBD9A7]]="toast.tipo === 'warning'"
          [class.bg-[var(--color-warning-soft)]]="toast.tipo === 'warning'"
          [class.text-[var(--color-warning)]]="toast.tipo === 'warning'"
          [class.border-[#F2C8CC]]="toast.tipo === 'error'"
          [class.bg-[var(--color-danger-soft)]]="toast.tipo === 'error'"
          [class.text-[var(--color-danger)]]="toast.tipo === 'error'"
          [class.border-[var(--color-line)]]="toast.tipo === 'info'"
          [class.bg-[var(--color-surface)]]="toast.tipo === 'info'"
          [class.text-[var(--color-ink)]]="toast.tipo === 'info'"
        >
          <div class="flex items-center gap-2.5">
            <span
              class="h-2.5 w-2.5 shrink-0 rounded-full"
              [class.bg-[var(--color-success)]]="toast.tipo === 'success'"
              [class.bg-[var(--color-warning)]]="toast.tipo === 'warning'"
              [class.bg-[var(--color-danger)]]="toast.tipo === 'error'"
              [class.bg-[var(--color-brand)]]="toast.tipo === 'info'"
            ></span>
            <span>{{ toast.texto }}</span>
          </div>

          <button
            type="button"
            (click)="toastService.cerrar(toast.id)"
            aria-label="Cerrar notificación"
            class="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full opacity-70 transition hover:bg-black/5 hover:opacity-100"
          >
            <app-icon name="close" [size]="12" />
          </button>
        </div>
      }
    </div>
  `
})
export class ToastNotificationsComponent {
  protected readonly toastService = inject(ToastService);
}
