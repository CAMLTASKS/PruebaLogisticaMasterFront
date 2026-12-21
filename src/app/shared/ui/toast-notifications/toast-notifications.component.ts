import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';

/**
 * Pila global de notificaciones flotantes basada en Signals.
 */
@Component({
  selector: 'app-toast-notifications',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none no-print" aria-live="polite">
      @for (toast of toastService.mensajes(); track toast.id) {
        <div
          class="pointer-events-auto flex items-center gap-2.5 rounded-xl bg-ink px-4 py-3 text-[13px] font-medium text-white shadow-lg"
          role="status"
        >
          <span
            class="h-2 w-2 rounded-full shrink-0"
            [class.bg-success]="toast.tipo === 'success'"
            [class.bg-warning]="toast.tipo === 'warning'"
            [class.bg-danger]="toast.tipo === 'error'"
            [class.bg-brand]="toast.tipo === 'info'"
          ></span>
          <span>{{ toast.texto }}</span>
          <button
            type="button"
            (click)="toastService.cerrar(toast.id)"
            class="ml-2 text-xs text-white/70 hover:text-white cursor-pointer"
            aria-label="Cerrar notificación"
          >
            ×
          </button>
        </div>
      }
    </div>
  `
})
export class ToastNotificationsComponent {
  protected readonly toastService = inject(ToastService);
}
