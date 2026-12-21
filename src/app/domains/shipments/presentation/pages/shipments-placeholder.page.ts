import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthService } from '../../../../core/services/auth.service';

/**
 * Vista protegida temporal para el módulo de Admisión y Liquidación (siguiente fase).
 */
@Component({
  selector: 'app-shipments-placeholder',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="min-h-screen bg-canvas px-4 py-10 sm:px-8">
      <div class="mx-auto max-w-4xl rounded-[18px] border border-line bg-surface p-8">
        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
          <div>
            <span class="inline-flex items-center gap-2 text-xs font-semibold text-success">
              <span class="pulse-dot bg-success"></span>
              Sesión JWT activa
            </span>
            <h1 class="mt-2 text-2xl font-semibold text-ink">Admisión y Liquidación de Envíos</h1>
            <p class="mt-1 text-sm text-muted">
              Operador autenticado: <strong class="text-ink">{{ authService.payload()?.unique_name }}</strong>
              ({{ authService.payload()?.role }})
            </p>
          </div>
          <button
            type="button"
            (click)="authService.logout()"
            class="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink hover:border-ink cursor-pointer"
          >
            Cerrar sesión
          </button>
        </div>
        <p class="mt-6 text-sm text-muted">
          Autenticación JWT y protección de rutas verificadas correctamente. El formulario completo de admisión,
          liquidación reactiva e impresión se implementará en la siguiente fase.
        </p>
      </div>
    </main>
  `
})
export class ShipmentsPlaceholderPage {
  protected readonly authService = inject(AuthService);
}
