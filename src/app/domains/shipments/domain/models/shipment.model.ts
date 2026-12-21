/**
 * Estados operativos reales del ciclo de vida de una remesa en la red logística.
 */
export type EtapaSeguimiento =
  | 'Admitido'
  | 'EnBodegaOrigen'
  | 'EnTransito'
  | 'EnCentroDistribucion'
  | 'EnReparto'
  | 'Novedad'
  | 'Entregado';

/**
 * Etiquetas legibles en español para cada estado logístico.
 */
export const ETIQUETAS_ESTADO_LOGISTICO: Readonly<Record<EtapaSeguimiento, string>> = {
  Admitido: 'Admitido',
  EnBodegaOrigen: 'En bodega origen',
  EnTransito: 'En tránsito',
  EnCentroDistribucion: 'Centro de distribución',
  EnReparto: 'En reparto',
  Novedad: 'Novedad operativa',
  Entregado: 'Entregado'
};

/**
 * Solicitud para actualizar el estado logístico y/o dirección de destino de una remesa.
 */
export interface ActualizarSeguimientoSolicitud {
  readonly estadoLogistico: EtapaSeguimiento;
  readonly nuevaDireccionDestino?: string | null;
  readonly observacion?: string | null;
}

/**
 * Fila resumida de envío retornada por el endpoint paginado de consulta.
 */
export interface ResumenEnvio {
  readonly numeroRemesa: number;
  readonly ciudadOrigen: string;
  readonly direccionOrigen: string;
  readonly ciudadDestino: string;
  readonly direccionDestino: string;
  readonly pesoKg: number;
  readonly volumenM3: number;
  readonly valorDeclaradoCop: number;
  readonly totalPagadoCop: number;
  readonly fechaCreacionUtc: string;
  readonly estadoLogistico?: EtapaSeguimiento;
}

/**
 * Datos completos de un participante (remitente o destinatario).
 */
export interface DetalleParticipante {
  readonly tipoDocumento: string;
  readonly numeroDocumento: string;
  readonly primerNombre: string;
  readonly segundoNombre: string | null;
  readonly primerApellido: string;
  readonly segundoApellido: string | null;
  readonly nombreCompleto: string;
  readonly codigoCiudad: string;
  readonly nombreCiudad: string;
  readonly direccion: string;
  readonly telefono: string;
}

/**
 * Desglose financiero calculado en el dominio y persistido como snapshot inmutable.
 */
export interface LiquidacionEnvio {
  readonly tarifaBaseCop: number;
  readonly tarifaKgAdicionalCop: number;
  readonly valorBrutoCop: number;
  readonly tasaRecargo: number;
  readonly cargoValorDeclaradoCop: number;
  readonly subtotalCop: number;
  readonly tasaIva: number;
  readonly valorIvaCop: number;
  readonly totalCop: number;
}

/**
 * Comprobante de factura de venta emitido a nombre del remitente.
 */
export interface FacturaVenta {
  readonly numeroFactura: string;
  readonly tipoDocumentoPagador: string;
  readonly numeroDocumentoPagador: string;
  readonly nombreCompletoPagador: string;
  readonly codigoCiudadPagador: string;
  readonly nombreCiudadPagador: string;
  readonly direccionPagador: string;
  readonly telefonoPagador: string;
  readonly valorBrutoCop: number;
  readonly cargoValorDeclaradoCop: number;
  readonly subtotalCop: number;
  readonly valorIvaCop: number;
  readonly valorTotalCop: number;
  readonly fechaEmisionUtc: string;
}

/**
 * Detalle completo de un envío registrado con su número de remesa y factura asociada.
 */
export interface EnvioRegistrado {
  readonly envioId: string;
  readonly numeroRemesa: number;
  readonly remitente: DetalleParticipante;
  readonly destinatario: DetalleParticipante;
  readonly largoM: number;
  readonly anchoM: number;
  readonly altoM: number;
  readonly volumenM3: number;
  readonly pesoKg: number;
  readonly valorDeclaradoCop: number;
  readonly liquidacion: LiquidacionEnvio;
  readonly factura: FacturaVenta;
  readonly fechaCreacionUtc: string;
  readonly estadoLogistico?: EtapaSeguimiento;
  readonly observacionSeguimiento?: string | null;
}

/**
 * Contenedor genérico de resultados paginados devuelto por el backend.
 */
export interface ResultadoPaginado<T> {
  readonly elementos: readonly T[];
  readonly pagina: number;
  readonly tamanoPagina: number;
  readonly totalRegistros: number;
}
