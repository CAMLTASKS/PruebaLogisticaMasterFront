/** Tipos de documento de identificación permitidos para remitente y destinatario. */
export const TIPOS_DOCUMENTO = ['CC', 'CE', 'NIT', 'Pasaporte'] as const;

/** Tipo de documento de identificación válido. */
export type TipoDocumento = (typeof TIPOS_DOCUMENTO)[number];

/** Ciudad capital departamental con código DANE oficial. */
export interface CiudadCatalogo {
  readonly codigo: string;
  readonly nombre: string;
  readonly departamento: string;
}

/** Rango vigente de valor declarado expuesto por el backend para pre-cálculo reactivo. */
export interface RangoValorDeclarado {
  readonly montoMinimoExclusivo: number;
  readonly montoMaximoInclusivo: number;
  readonly tasaRecargo: number;
}

/** Configuración tarifaria vigente leída desde MySQL (sin valores quemados). */
export interface ConfiguracionTarifaria {
  readonly pesoBaseKg: number;
  readonly tarifaBaseCop: number;
  readonly tarifaKgAdicionalCop: number;
  readonly valorDeclaradoMaximoCop: number;
  readonly volumenMaximoM3: number;
  readonly tasaIva: number;
  readonly rangos: readonly RangoValorDeclarado[];
}

/** Resultado reactivo de pre-liquidación calculado en tiempo real con Angular Signals. */
export interface LiquidacionPreview {
  readonly volumenM3: number;
  readonly volumenExcedido: boolean;
  readonly valorDeclaradoExcedido: boolean;
  readonly valorBrutoCop: number;
  readonly tasaRecargo: number;
  readonly cargoValorDeclaradoCop: number;
  readonly subtotalCop: number;
  readonly valorIvaCop: number;
  readonly totalCop: number;
}

/** Datos de entrada de un participante del envío (remitente o destinatario). */
export interface CrearParticipanteSolicitud {
  readonly tipoDocumento: TipoDocumento;
  readonly numeroDocumento: string;
  readonly primerNombre: string;
  readonly segundoNombre: string | null;
  readonly primerApellido: string;
  readonly segundoApellido: string | null;
  readonly codigoCiudad: string;
  readonly direccion: string;
  readonly telefono: string;
}

/** Contrato de entrada para registrar un envío (principio Zero-Trust: sin montos ni remesa). */
export interface CrearEnvioSolicitud {
  readonly remitente: CrearParticipanteSolicitud;
  readonly destinatario: CrearParticipanteSolicitud;
  readonly largoM: number;
  readonly anchoM: number;
  readonly altoM: number;
  readonly pesoKg: number;
  readonly valorDeclaradoCop: number;
}
