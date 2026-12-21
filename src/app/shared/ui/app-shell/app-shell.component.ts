import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TrackingRealtimeService } from '../../../domains/shipments/infrastructure/tracking-realtime.service';
import { NavbarComponent } from '../navbar/navbar.component';

/**
 * Contenedor estructural autenticado que agrupa el menú independiente y el área principal de vistas.
 */
@Component({
  selector: 'app-shell',
  imports: [NavbarComponent, RouterOutlet],
  templateUrl: './app-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppShellComponent implements OnInit, OnDestroy {
  private readonly realtimeService = inject(TrackingRealtimeService);

  ngOnInit(): void {
    this.realtimeService.conectar();
  }

  ngOnDestroy(): void {
    this.realtimeService.desconectar();
  }
}
