import { AxiosError } from 'axios'

/** Extrae un mensaje legible de un error de DRF. */
export function parseAuthError(error: unknown): string {
  if (error instanceof AxiosError && error.response) {
    const data = error.response.data as Record<string, unknown> | undefined

    if (data?.detail && typeof data.detail === 'string') {
      return data.detail
    }
    // Toma el primer error de campo (email, password, etc.).
    if (data && typeof data === 'object') {
      const first = Object.values(data)[0]
      if (Array.isArray(first) && typeof first[0] === 'string') return first[0]
      if (typeof first === 'string') return first
    }
    if (error.response.status >= 500) return 'Error del servidor. Intenta de nuevo.'
  }
  return 'No pudimos conectar. Revisa tu conexión e intenta de nuevo.'
}
