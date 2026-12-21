import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ProblemDetailsError } from '../../../core/models/auth.model';
import { ToastService } from '../../../core/services/toast.service';
import {
  CrearUsuarioSolicitud,
  ParametroTarifarioAdmin,
  RangoAdmin,
  RegistroAuditoria,
  UsuarioAdmin
} from '../domain/models/admin.model';
import { AdminApiService } from '../infrastructure/admin-api.service';

/**
 * Store reactivo basado en Signals para parametrías tarifarias y administración de usuarios.
 */
@Injectable({ providedIn: 'root' })
export class AdminStore {
  private readonly adminApi = inject(AdminApiService);
  private readonly toastService = inject(ToastService);

  private readonly _parametros = signal<readonly ParametroTarifarioAdmin[]>([]);
  private readonly _rangos = signal<readonly RangoAdmin[]>([]);
  private readonly _usuarios = signal<readonly UsuarioAdmin[]>([]);
  private readonly _auditoria = signal<readonly RegistroAuditoria[]>([]);
  private readonly _cargando = signal<boolean>(false);
  private readonly _guardando = signal<boolean>(false);
  private readonly _error = signal<string | null>(null);

  /** Parámetros tarifarios y operativos cargados desde MySQL. */
  readonly parametros = this._parametros.asReadonly();

  /** Escalas de valor declarado cargadas desde MySQL. */
  readonly rangos = this._rangos.asReadonly();

  /** Usuarios registrados en la plataforma. */
  readonly usuarios = this._usuarios.asReadonly();

  /** Registros inmutables de auditoría. */
  readonly auditoria = this._auditoria.asReadonly();

  /** Indica si se están cargando los catálogos administrativos. */
  readonly cargando = this._cargando.asReadonly();

  /** Indica si existe una operación de guardado en curso. */
  readonly guardando = this._guardando.asReadonly();

  /** Error de carga general. */
  readonly error = this._error.asReadonly();

  /** Carga en paralelo parámetros, escalas y usuarios. */
  cargarTodo(): void {
    this._cargando.set(true);
    this._error.set(null);

    forkJoin({
      parametros: this.adminApi.listarParametros(),
      rangos: this.adminApi.listarRangos(),
      usuarios: this.adminApi.listarUsuarios(),
      auditoria: this.adminApi.listarAuditoria(100)
    }).subscribe({
      next: ({ parametros, rangos, usuarios, auditoria }) => {
        this._parametros.set(parametros);
        this._rangos.set(rangos);
        this._usuarios.set(usuarios);
        this._auditoria.set(auditoria);
        this._cargando.set(false);
      },
      error: () => {
        this._cargando.set(false);
        this._error.set('No fue posible cargar la configuración administrativa.');
      }
    });
  }

  /** Actualiza el valor de un parámetro tarifario en vivo. */
  actualizarParametro(clave: string, valorDecimal: number): void {
    if (!Number.isFinite(valorDecimal) || valorDecimal <= 0) {
      this.toastService.mostrar('El valor del parámetro debe ser mayor a 0.', 'error');
      return;
    }

    this._guardando.set(true);
    this.adminApi.actualizarParametro(clave, { valorDecimal }).subscribe({
      next: (actualizado) => {
        this._guardando.set(false);
        this._parametros.update((lista) =>
          lista.map((p) => (p.clave === actualizado.clave ? actualizado : p))
        );
        this.toastService.mostrar(`Parámetro ${clave} actualizado en caliente.`, 'success');
      },
      error: (err: unknown) => {
        this._guardando.set(false);
        this.toastService.mostrar(this.extraerMensajeError(err), 'error');
      }
    });
  }

  /** Actualiza la tasa de recargo o estado activo de una escala. */
  actualizarRango(id: number, tasaRecargo: number, activo: boolean): void {
    if (!Number.isFinite(tasaRecargo) || tasaRecargo < 0 || tasaRecargo > 1) {
      this.toastService.mostrar('La tasa debe estar entre 0 y 1 (ej. 0.015 para 1.5%).', 'error');
      return;
    }

    this._guardando.set(true);
    this.adminApi.actualizarRango(id, { tasaRecargo, activo }).subscribe({
      next: (actualizado) => {
        this._guardando.set(false);
        this._rangos.update((lista) =>
          lista.map((r) => (r.id === actualizado.id ? actualizado : r))
        );
        this.toastService.mostrar(`Escala #${id} actualizada.`, 'success');
      },
      error: (err: unknown) => {
        this._guardando.set(false);
        this.toastService.mostrar(this.extraerMensajeError(err), 'error');
      }
    });
  }

  /** Crea un nuevo usuario operador o coordinador. */
  crearUsuario(solicitud: CrearUsuarioSolicitud, alCompletar?: () => void): void {
    this._guardando.set(true);
    this.adminApi.crearUsuario(solicitud).subscribe({
      next: (creado) => {
        this._guardando.set(false);
        this._usuarios.update((lista) => [...lista, creado]);
        this.toastService.mostrar(`Usuario '${creado.nombreUsuario}' creado correctamente.`, 'success');
        alCompletar?.();
      },
      error: (err: unknown) => {
        this._guardando.set(false);
        this.toastService.mostrar(this.extraerMensajeError(err), 'error');
      }
    });
  }

  /** Cambia el rol o estado activo de un usuario existente. */
  actualizarUsuario(id: string, rol: string, activo: boolean): void {
    this._guardando.set(true);
    this.adminApi.actualizarUsuario(id, { rol, activo }).subscribe({
      next: (actualizado) => {
        this._guardando.set(false);
        this._usuarios.update((lista) =>
          lista.map((u) => (u.id === actualizado.id ? actualizado : u))
        );
        this.toastService.mostrar(`Usuario '${actualizado.nombreUsuario}' actualizado.`, 'success');
      },
      error: (err: unknown) => {
        this._guardando.set(false);
        this.toastService.mostrar(this.extraerMensajeError(err), 'error');
      }
    });
  }

  private extraerMensajeError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const cuerpo = err.error as ProblemDetailsError | null;
      if (cuerpo?.detail) return cuerpo.detail;
      if (cuerpo?.title) return cuerpo.title;
    }
    return 'No fue posible completar la operación administrativa.';
  }
}
