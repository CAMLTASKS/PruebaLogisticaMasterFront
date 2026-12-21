/** Rutas de endpoints de la API y claves de almacenamiento en sesión. */
export const API_ENDPOINTS = {
  authLogin: '/auth/login',
  pricingConfig: '/pricing/configuration',
  cities: '/cities',
  shipments: '/shipments'
} as const;

/** Claves de almacenamiento en sesión del navegador. */
export const STORAGE_KEYS = {
  jwtToken: 'logistics_jwt_token'
} as const;
