import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios'
import { useAuthStore } from '@/stores/auth'

const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api'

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

async function refreshAccessToken(): Promise<string | null> {
  const { refresh, setAccess, logout } = useAuthStore.getState()
  if (!refresh) return null

  try {
    const { data } = await refreshClient.post('/auth/refresh/', { refresh })
    setAccess(data.access)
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

    return Promise.reject(error)
  },
)
