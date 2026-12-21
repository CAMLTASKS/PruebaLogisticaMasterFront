/** Patrones estrictos de entrada alineados con los objetos de valor del backend. */
export const INPUT_PATTERNS = {
  username: /^[a-zA-Z0-9._@-]{0,50}$/,
  usernameChar: /^[a-zA-Z0-9._@-]$/,
  letters: /^[\p{L} ]*$/u,
  lettersChar: /^[\p{L} ]$/u,
  numbers: /^\d*$/,
  numbersChar: /^\d$/,
  alphanumeric: /^[a-zA-Z0-9-]*$/,
  alphanumericChar: /^[a-zA-Z0-9-]$/,
  decimal: /^\d*(?:[.,]\d{0,3})?$/,
  decimalChar: /^[\d.,]$/,
  address: /^[\p{L}\p{N} #-]*$/u,
  addressChar: /^[\p{L}\p{N} #-]$/u
} as const;

/** Modos de restricción soportados por la directiva de entrada estricta. */
export type StrictInputMode =
  | 'username'
  | 'letters'
  | 'numbers'
  | 'alphanumeric'
  | 'decimal'
  | 'address';
