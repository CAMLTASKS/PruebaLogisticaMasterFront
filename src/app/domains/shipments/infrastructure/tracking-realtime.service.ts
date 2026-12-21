import { Injectable, inject } from '@angular/core';
import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel
} from '@microsoft/signalr';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { TrackingStore } from '../application/tracking.store';
import { EnvioRegistrado } from '../domain/models/shipment.model';

/**
 * Servicio de infraestructura para recibir notificaciones en tiempo real vía SignalR
 * sobre nuevas remesas emitidas y cambios de estado logístico.
 */
@Injectable({ providedIn: 'root' })
export class TrackingRealtimeService {
  private readonly authService = inject(AuthService);
  private readonly trackingStore = inject(TrackingStore);
  private readonly toastService = inject(ToastService);

  private conexion: HubConnection | null = null;

  /** Inicia la conexión autenticada al hub SignalR `/hubs/tracking`. */
  conectar(): void {
    if (!this.authService.isAuthenticated()) return;
    if (this.conexion && this.conexion.state !== HubConnectionState.Disconnected) return;

    const basePrefix = environment.apiUrl.replace(/\/api\/v1$/, '');
    this.conexion = new HubConnectionBuilder()
      .withUrl(`${basePrefix}/hubs/tracking`, {
        accessTokenFactory: () => this.authService.token() ?? ''
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    this.conexion.on('EnvioCreado', (envio: EnvioRegistrado) => {
      this.trackingStore.aplicarActualizacionTiempoReal(envio, true);
      this.toastService.mostrar(
        `Nueva remesa #${envio.numeroRemesa} recibida en vivo.`,
        'info'
      );
    });

    this.conexion.on('SeguimientoActualizado', (envio: EnvioRegistrado) => {
      this.trackingStore.aplicarActualizacionTiempoReal(envio, false);
      this.toastService.mostrar(
        `Remesa #${envio.numeroRemesa} actualizada a ${envio.estadoLogistico ?? 'Admitido'}.`,
        'info'
      );
    });

    void this.conexion.start().catch(() => undefined);
  }

  /** Cierra la conexión SignalR activa al salir de la sesión o destruir el shell. */
  desconectar(): void {
    if (!this.conexion) return;
    const actual = this.conexion;
    this.conexion = null;
    void actual.stop().catch(() => undefined);
  }
}
