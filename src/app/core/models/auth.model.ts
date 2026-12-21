/** Credenciales enviadas al endpoint de autenticación. */
export interface AutenticarUsuarioSolicitud {
  readonly nombreUsuario: string;
  readonly contrasena: string;
}

/** Respuesta emitida por POST /api/v1/auth/login. */
export interface UsuarioAutenticado {
  readonly token: string;
  readonly tipoToken: string;
  readonly expiraEnUtc: string;
  readonly nombreUsuario: string;
  readonly nombreCompleto: string;
  readonly rol: string;
}

/** Roles de negocio reconocidos en la plataforma logística. */
export type RolUsuario = 'OperadorLogistico' | 'CoordinadorLogistico' | 'Administrator';

/** Información decodificada del payload JWT para control de expiración y roles en UI. */
export interface JwtPayloadInfo {
  readonly sub: string;
  readonly unique_name: string;
  readonly role?: string;
  readonly 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'?: string;
  readonly exp: number;
}

/** Contrato de error RFC 7807 ProblemDetails retornado por la API. */
export interface ProblemDetailsError {
  readonly type?: string;
  readonly title?: string;
  readonly status?: number;
  readonly detail?: string;
  readonly instance?: string;
  readonly errors?: Readonly<Record<string, readonly string[]>>;
  readonly traceId?: string;
}
