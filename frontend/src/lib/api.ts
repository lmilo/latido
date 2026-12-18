import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios'
import { useAuthStore } from '@/stores/auth'

const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:8140/api'

export const api = axios.create({ baseURL })

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const { access } = useAuthStore.getState()
  if (access) {
    config.headers.Authorization = `Bearer ${access}`
  }
  return config
})

// Cliente aparte (sin interceptores) para refrescar y evitar bucles.
const refreshClient = axios.create({ baseURL })

let refreshing: Promise<string | null> | null = null

export async function revokeRefresh(refresh: string): Promise<void> {
  await refreshClient.post('/auth/logout/', { refresh }, { timeout: 5000 })
}

async function refreshAccessToken(): Promise<string | null> {
  const { refresh, setAccess, logout } = useAuthStore.getState()
  if (!refresh) return null

  try {
    const { data } = await refreshClient.post('/auth/refresh/', { refresh })
    // El servidor rota el refresh y pone el anterior en lista negra:
    // hay que guardar el nuevo o la próxima renovación falla.
    setAccess(data.access, data.refresh)
    return data.access
  } catch {
    logout()
    return null
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined

    if (error.response?.status === 401 && original && !original._retry) {
      original._retry = true
      // Coalesce peticiones de refresh concurrentes en una sola.
      refreshing ??= refreshAccessToken().finally(() => {
        refreshing = null
      })
      const newAccess = await refreshing
      if (newAccess) {
        original.headers = { ...original.headers, Authorization: `Bearer ${newAccess}` }
        return api(original)
      }
    }

    // La política cambió (o falta la autorización de datos de salud): el
    // servidor responde 403 y la puerta de consentimiento vuelve a pedirla.
    // El 403 de fotos sin autorizar es otra finalidad y no bloquea la app.
    const detail = (error.response?.data as { detail?: string } | undefined)?.detail
    if (error.response?.status === 403 && detail?.includes('autorización para tratar tus datos de salud')) {
      const { user, setUser } = useAuthStore.getState()
      if (user) setUser({ ...user, consent_current: false })
    }

    return Promise.reject(error)
  },
)
