import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Vista protegida temporal para el módulo de Reportes de Ventas (siguiente fase).
 */
@Component({
  selector: 'app-reports-placeholder',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="min-h-screen bg-canvas px-4 py-10 sm:px-8">
      <div class="mx-auto max-w-4xl rounded-[18px] border border-line bg-surface p-8">
        <h1 class="text-2xl font-semibold text-ink">Reporte de Envíos y Reimpresión</h1>
        <p class="mt-2 text-sm text-muted">Módulo reservado para la siguiente fase del frontend.</p>
      </div>
    </main>
  `
})
export class ReportsPlaceholderPage {}
