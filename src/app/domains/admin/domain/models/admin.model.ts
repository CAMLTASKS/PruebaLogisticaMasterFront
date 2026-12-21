/** Parámetro tarifario u operativo administrable en vivo. */
export interface ParametroTarifarioAdmin {
  readonly clave: string;
  readonly valorDecimal: number;
  readonly descripcion: string;
  readonly fechaActualizacionUtc: string;
}

/** Solicitud para actualizar un parámetro tarifario. */
export interface ActualizarParametroSolicitud {
  readonly valorDecimal: number;
  readonly descripcion?: string | null;
}

/** Escala de valor declarado administrable. */
export interface RangoAdmin {
  readonly id: number;
  readonly montoMinimoExclusivo: number;
  readonly montoMaximoInclusivo: number;
  readonly tasaRecargo: number;
  readonly activo: boolean;
}

/** Solicitud para actualizar tasa y estado de una escala. */
export interface ActualizarRangoSolicitud {
  readonly tasaRecargo: number;
  readonly activo: boolean;
}

/** Usuario operativo o coordinador administrable. */
export interface UsuarioAdmin {
  readonly id: string;
  readonly nombreUsuario: string;
  readonly correo: string;
  readonly nombreCompleto: string;
  readonly rol: string;
  readonly activo: boolean;
}

/** Solicitud para crear un nuevo usuario. */
export interface CrearUsuarioSolicitud {
  readonly nombreUsuario: string;
  readonly correo: string;
  readonly contrasena: string;
  readonly nombreCompleto: string;
  readonly rol: 'OperadorLogistico' | 'CoordinadorLogistico';
}

/** Solicitud para cambiar el rol o estado activo de un usuario. */
export interface ActualizarUsuarioEstadoSolicitud {
  readonly rol: string;
  readonly activo: boolean;
}

/** Registro inmutable de la bitácora de auditoría. */
export interface RegistroAuditoria {
  readonly id: string;
  readonly usuarioId: string;
  readonly nombreUsuario: string;
  readonly entidad: string;
  readonly identificadorEntidad: string;
  readonly accion: string;
  readonly valorAnterior: string | null;
  readonly valorNuevo: string;
  readonly fechaUtc: string;
}
