import { Injectable, signal } from '@angular/core';

/** Estructura de un mensaje de notificación flotante. */
export interface ToastMensaje {
  readonly id: number;
  readonly texto: string;
  readonly tipo: 'info' | 'success' | 'warning' | 'error';
}

/**
 * Servicio global de notificaciones toast basado en Signals.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly _mensajes = signal<readonly ToastMensaje[]>([]);
  private siguienteId = 1;

  /** Lista reactiva de notificaciones activas. */
  readonly mensajes = this._mensajes.asReadonly();

  /** Muestra una nueva notificación y programa su cierre automático. */
  mostrar(texto: string, tipo: ToastMensaje['tipo'] = 'info', duracionMs = 3500): void {
    const id = this.siguienteId++;
    this._mensajes.update((actual) => [...actual, { id, texto, tipo }]);

    setTimeout(() => {
      this.cerrar(id);
    }, duracionMs);
  }

  /** Cierra y elimina una notificación activa por su identificador. */
  cerrar(id: number): void {
    this._mensajes.update((actual) => actual.filter((m) => m.id !== id));
  }
}
