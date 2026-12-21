/**
 * Etapas operativas visibles en la línea de tiempo de seguimiento de una remesa.
 */
export type EtapaSeguimiento = 'Admitido' | 'En tránsito' | 'En reparto' | 'Entregado';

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
