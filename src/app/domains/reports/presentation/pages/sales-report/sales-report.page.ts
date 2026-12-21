import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ColombiaMapComponent } from '../../../../../shared/ui/colombia-map/colombia-map.component';
import { AppIconComponent } from '../../../../../shared/ui/icon/icon.component';
import { PrintDialogModalComponent } from '../../../../../shared/ui/print-dialog-modal/print-dialog-modal.component';
import { ReportsStore } from '../../../application/reports.store';

/**
 * Vista de Administración y Reporte de Ventas (HU-05):
 * Grid tabular con búsqueda, acciones directas de reimpresión de Guía/Factura e inspector en vivo.
 */
@Component({
  selector: 'app-sales-report-page',
  imports: [
    CurrencyPipe,
    DecimalPipe,
    RouterLink,
    ColombiaMapComponent,
    PrintDialogModalComponent,
    AppIconComponent
  ],
  templateUrl: './sales-report.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SalesReportPage implements OnInit {
  protected readonly reportsStore = inject(ReportsStore);

  /** Carga los registros de ventas al ingresar al módulo de reportes. */
  ngOnInit(): void {
    this.reportsStore.cargarReportes();
  }

  /** Actualiza el filtro de búsqueda en tiempo real. */
  onBuscar(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.reportsStore.terminoBusqueda.set(input.value);
  }
}
