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
