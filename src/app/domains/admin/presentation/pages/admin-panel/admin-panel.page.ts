import { CurrencyPipe, DatePipe, PercentPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { StrictInputDirective } from '../../../../../shared/directives/strict-input.directive';
import { AdminStore } from '../../../application/admin.store';
import {
  CrearUsuarioSolicitud,
  RangoAdmin,
  UsuarioAdmin
} from '../../../domain/models/admin.model';

/** Pestaña activa del panel administrativo. */
export type PestanaAdmin = 'parametros' | 'rangos' | 'usuarios' | 'auditoria';

/**
 * Panel administrativo exclusivo para Coordinadores Logísticos.
 * Permite ajustar parámetros tarifarios en vivo, escalas de valor declarado
 * y administrar usuarios y roles del sistema.
 */
@Component({
  selector: 'app-admin-panel',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    DatePipe,
    PercentPipe,
    StrictInputDirective
  ],
  templateUrl: './admin-panel.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminPanelPage implements OnInit {
  protected readonly adminStore = inject(AdminStore);
  private readonly fb = inject(NonNullableFormBuilder);

  /** Pestaña actualmente visible. */
  protected readonly pestanaActiva = signal<PestanaAdmin>('parametros');

  /** Borradores editables por clave de parámetro tarifario. */
  protected readonly borradorParametros = signal<Record<string, string>>({});

  /** Borradores editables de tasa de recargo por id de escala. */
  protected readonly borradorTasasRango = signal<Record<number, string>>({});

  /** Formulario reactivo para crear nuevos usuarios operativos o coordinadores. */
  protected readonly formularioUsuario = this.fb.group({
    nombreUsuario: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    nombreCompleto: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    contrasena: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100)]],
    rol: ['OperadorLogistico' as 'OperadorLogistico' | 'CoordinadorLogistico', [Validators.required]]
  });

  ngOnInit(): void {
    this.adminStore.cargarTodo();
  }

  /** Cambia la pestaña activa del panel administrativo. */
  protected seleccionarPestana(pestana: PestanaAdmin): void {
    this.pestanaActiva.set(pestana);
  }

  /** Obtiene el valor textual actual para editar un parámetro. */
  protected valorBorradorParametro(clave: string, valorActual: number): string {
    const mapa = this.borradorParametros();
    return mapa[clave] ?? String(valorActual);
  }

  /** Registra el cambio en el borrador de un parámetro tarifario. */
  protected alEditarParametro(clave: string, evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.borradorParametros.update((actual) => ({ ...actual, [clave]: input.value }));
  }

  /** Persiste el nuevo valor decimal de un parámetro tarifario. */
  protected alGuardarParametro(clave: string, valorActual: number): void {
    const texto = this.valorBorradorParametro(clave, valorActual).replace(',', '.');
    const numero = Number(texto);
    if (!Number.isFinite(numero) || numero < 0) {
      return;
    }
    this.adminStore.actualizarParametro(clave, numero);
  }

  /** Obtiene el valor textual actual para editar la tasa de un rango. */
  protected valorBorradorTasa(rango: RangoAdmin): string {
    const mapa = this.borradorTasasRango();
    return mapa[rango.id] ?? String(rango.tasaRecargo);
  }

  /** Registra el cambio en el borrador de tasa de una escala. */
  protected alEditarTasaRango(id: number, evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.borradorTasasRango.update((actual) => ({ ...actual, [id]: input.value }));
  }

  /** Guarda la tasa modificada manteniendo el estado activo del rango. */
  protected alGuardarRango(rango: RangoAdmin): void {
    const texto = this.valorBorradorTasa(rango).replace(',', '.');
    const tasa = Number(texto);
    if (!Number.isFinite(tasa) || tasa < 0 || tasa > 1) {
      return;
    }
    this.adminStore.actualizarRango(rango.id, tasa, rango.activo);
  }

  /** Alterna el estado activo/inactivo de una escala de valor declarado. */
  protected alAlternarEstadoRango(rango: RangoAdmin): void {
    const texto = this.valorBorradorTasa(rango).replace(',', '.');
    const tasa = Number(texto);
    const tasaFinal = Number.isFinite(tasa) && tasa >= 0 && tasa <= 1 ? tasa : rango.tasaRecargo;
    this.adminStore.actualizarRango(rango.id, tasaFinal, !rango.activo);
  }

  /** Envía la solicitud de creación de un nuevo usuario. */
  protected alCrearUsuario(): void {
    if (this.formularioUsuario.invalid) {
      this.formularioUsuario.markAllAsTouched();
      return;
    }

    const solicitud: CrearUsuarioSolicitud = this.formularioUsuario.getRawValue();
    this.adminStore.crearUsuario(solicitud, () => {
      this.formularioUsuario.reset({
        nombreUsuario: '',
        correo: '',
        nombreCompleto: '',
        contrasena: '',
        rol: 'OperadorLogistico'
      });
    });
  }

  /** Cambia el rol de un usuario existente desde el selector de la tabla. */
  protected alCambiarRolUsuario(usuario: UsuarioAdmin, evento: Event): void {
    const select = evento.target as HTMLSelectElement;
    const nuevoRol = select.value;
    if (!nuevoRol || nuevoRol === usuario.rol) {
      return;
    }
    this.adminStore.actualizarUsuario(usuario.id, nuevoRol, usuario.activo);
  }

  /** Activa o desactiva el acceso de un usuario existente. */
  protected alAlternarEstadoUsuario(usuario: UsuarioAdmin): void {
    this.adminStore.actualizarUsuario(usuario.id, usuario.rol, !usuario.activo);
  }
}
