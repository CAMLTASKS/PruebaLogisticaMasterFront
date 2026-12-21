import { ChangeDetectionStrategy, Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { INPUT_PATTERNS } from '../../../../core/constants/validation.constants';
import { ProblemDetailsError } from '../../../../core/models/auth.model';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { StrictInputDirective } from '../../../../shared/directives/strict-input.directive';

/**
 * Página de inicio de sesión (HU-01) diseñada bajo el sistema visual Bento de Inter Rapidísimo.
 * Implementa validaciones reactivas estrictas con Signals, control de teclado y consumo seguro del API JWT.
 */
@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [StrictInputDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.page.html'
})
export class LoginPage implements OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toastService = inject(ToastService);

  readonly usuario = signal<string>('');
  readonly contrasena = signal<string>('');
  readonly usuarioTocado = signal<boolean>(false);
  readonly contrasenaTocado = signal<boolean>(false);
  readonly mostrarContrasena = signal<boolean>(false);
  readonly cargando = signal<boolean>(false);
  readonly errorServidor = signal<string | null>(null);
  readonly horaColombia = signal<string>(this.obtenerHoraColombia());

  private readonly relojIntervalo = setInterval(() => {
    this.horaColombia.set(this.obtenerHoraColombia());
  }, 15_000);

  /** Error de validación en tiempo real para el campo usuario. */
  readonly errorUsuario = computed<string | null>(() => {
    if (!this.usuarioTocado()) return null;
    const valor = this.usuario().trim();
    if (!valor) return 'El usuario es obligatorio.';
    if (!INPUT_PATTERNS.username.test(valor)) {
      return 'Solo se permiten letras, números y . _ @ - (máx. 50 caracteres).';
    }
    return null;
  });

  /** Error de validación en tiempo real para el campo contraseña. */
  readonly errorContrasena = computed<string | null>(() => {
    if (!this.contrasenaTocado()) return null;
    const valor = this.contrasena();
    if (!valor.trim()) return 'La contraseña es obligatoria.';
    if (valor.length > 128) return 'La contraseña excede la longitud máxima permitida (128).';
    return null;
  });

  /** Habilita el botón de envío únicamente cuando ambos campos son válidos y no hay petición en curso. */
  readonly puedeEnviar = computed<boolean>(() => {
    const userVal = this.usuario().trim();
    const passVal = this.contrasena();
    return (
      !this.cargando() &&
      userVal.length > 0 &&
      INPUT_PATTERNS.username.test(userVal) &&
      passVal.trim().length > 0 &&
      passVal.length <= 128
    );
  });

  ngOnDestroy(): void {
    clearInterval(this.relojIntervalo);
  }

  /** Actualiza el valor del usuario y limpia errores previos del servidor. */
  actualizarUsuario(event: Event): void {
    this.usuario.set((event.target as HTMLInputElement).value);
    this.usuarioTocado.set(true);
    this.errorServidor.set(null);
  }

  /** Actualiza el valor de la contraseña y limpia errores previos del servidor. */
  actualizarContrasena(event: Event): void {
    this.contrasena.set((event.target as HTMLInputElement).value);
    this.contrasenaTocado.set(true);
    this.errorServidor.set(null);
  }

  /** Alterna la visibilidad de la contraseña en texto plano u oculto. */
  alternarVisibilidadContrasena(): void {
    this.mostrarContrasena.update((actual) => !actual);
  }

  /** Autocompleta las credenciales de prueba documentadas para agilizar la evaluación. */
  autocompletarPrueba(): void {
    this.usuario.set('admin.logistica');
    this.contrasena.set('Admision2026*');
    this.usuarioTocado.set(true);
    this.contrasenaTocado.set(true);
    this.errorServidor.set(null);
  }

  /** Muestra una notificación informando que la recuperación no hace parte del alcance. */
  notificarRecuperacion(): void {
    this.toastService.mostrar('La recuperación de acceso no hace parte de la prueba.', 'info');
  }

  /** Envía las credenciales al API de autenticación y redirige a una ruta interna segura. */
  iniciarSesion(event: Event): void {
    event.preventDefault();
    this.usuarioTocado.set(true);
    this.contrasenaTocado.set(true);

    if (!this.puedeEnviar()) return;

    this.cargando.set(true);
    this.errorServidor.set(null);

    this.authService
      .login({
        nombreUsuario: this.usuario().trim(),
        contrasena: this.contrasena()
      })
      .subscribe({
        next: (respuesta) => {
          this.cargando.set(false);
          this.toastService.mostrar(`Bienvenido, ${respuesta.nombreCompleto}`, 'success');
          const rawReturnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          const returnUrl =
            rawReturnUrl && rawReturnUrl.startsWith('/') && !rawReturnUrl.startsWith('//')
              ? rawReturnUrl
              : '/shipments';
          void this.router.navigateByUrl(returnUrl);
        },
        error: (err: unknown) => {
          this.cargando.set(false);
          this.errorServidor.set(this.extraerMensajeError(err));
        }
      });
  }

  private extraerMensajeError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) {
        return 'No se pudo conectar con la API. Verifica que el backend esté ejecutándose en https://localhost:7184.';
      }
      const problem = err.error as ProblemDetailsError | null;
      if (problem?.detail) return problem.detail;
      if (problem?.title) return problem.title;
    }

    return 'No fue posible iniciar sesión. Verifica tus credenciales e intenta nuevamente.';
  }

  private obtenerHoraColombia(): string {
    try {
      const ahora = new Intl.DateTimeFormat('es-CO', {
        timeZone: 'America/Bogota',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(new Date());
      return `Hora local · ${ahora}`;
    } catch {
      return 'Hora local';
    }
  }
}
