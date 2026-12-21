import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { TrackingStore } from '../../../domains/shipments/application/tracking.store';
import { AppIconComponent } from '../icon/icon.component';

/**
 * Componente independiente de barra de navegación superior fija para rutas autenticadas.
 * Incluye enlaces principales, selector rápido de guía, temporizador JWT en vivo y cierre de sesión.
 */
@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, AppIconComponent],
  templateUrl: './navbar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NavbarComponent {
  protected readonly authService = inject(AuthService);
  protected readonly trackingStore = inject(TrackingStore);

  private readonly _ahoraMs = signal<number>(Date.now());

  /** Tiempo restante formateado (MM:SS) de la sesión JWT activa. */
  readonly tiempoRestanteJwt = computed<string>(() => {
    const expira = this.authService.expiraEnMs();
    if (!expira) return '00:00';
    const segundos = Math.max(0, Math.floor((expira - this._ahoraMs()) / 1000));
    const min = Math.floor(segundos / 60);
    const seg = segundos % 60;
    return `${String(min).padStart(2, '0')}:${String(seg).padStart(2, '0')}`;
  });

  constructor() {
    effect((onCleanup) => {
      if (!this.authService.isAuthenticated()) return;
      const timerId = setInterval(() => {
        this._ahoraMs.set(Date.now());
      }, 1000);
      onCleanup(() => clearInterval(timerId));
    });
  }

  /**
   * Cambia la remesa activa desde el selector rápido de la barra superior o limpia la selección.
   */
  onCambioGuiaRapida(evento: Event): void {
    const select = evento.target as HTMLSelectElement;
    if (!select.value) {
      this.trackingStore.limpiarSeleccion();
      return;
    }
    const numero = Number(select.value);
    if (Number.isFinite(numero) && numero > 0) {
      this.trackingStore.seleccionarRemesa(numero);
    }
  }

  /**
   * Cierra la sesión actual y redirige al login.
   */
  cerrarSesion(): void {
    this.authService.logout(true);
  }
}
