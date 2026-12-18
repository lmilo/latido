import { api, revokeRefresh } from '@/lib/api'
import { type User, useAuthStore } from '@/stores/auth'

export interface AuthResponse {
  access: string
  refresh: string
  user: User
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  email: string
  full_name: string
  password: string
  accepts_health_data: boolean
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/login/', payload)
  return data
}

export async function register(payload: RegisterPayload): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/register/', payload)
  return data
}

export async function fetchMe(): Promise<User> {
  const { data } = await api.get<User>('/auth/me/')
  return data
}

/** Cierra la sesión: revoca el refresh en el servidor y limpia el dispositivo.
 * Si la red falla, la sesión local se cierra igual. */
export async function signOut(): Promise<void> {
  const { refresh, logout } = useAuthStore.getState()
  if (refresh) await revokeRefresh(refresh).catch(() => {})
  logout()
}

export async function acceptConsent(): Promise<User> {
  const { data } = await api.post<User>('/auth/consent/', { accepts_health_data: true })
  return data
}

/** Descarga todos los datos de la cuenta como JSON (Ley 1581, art. 8). */
export async function downloadMyData(): Promise<void> {
  const { data, headers } = await api.get<Blob>('/auth/me/export/', { responseType: 'blob' })
  const name = /filename="([^"]+)"/.exec(String(headers['content-disposition']))?.[1] ?? 'latido-mis-datos.json'
  const url = URL.createObjectURL(data)
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  URL.revokeObjectURL(url)
}

/** Borra la cuenta y todos sus datos. Después cierra la sesión local. */
export async function deleteAccount(password: string): Promise<void> {
  await api.delete('/auth/me/', { data: { password } })
  useAuthStore.getState().logout()
}
