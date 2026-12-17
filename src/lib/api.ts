/**
 * URL base del backend. Se configura con VITE_API_URL (ver .env.example).
 * En desarrollo cae a http://localhost:3000.
 */
export const API_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ??
  'http://localhost:3000';