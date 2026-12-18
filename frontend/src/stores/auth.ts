import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { queryClient } from '@/lib/queryClient'

export interface User {
  id: number
  email: string
  full_name: string
  date_joined: string
  /** false si falta aceptar la versión vigente de la política (Ley 1581). */
  consent_current?: boolean
  /** Autorización aparte y opcional para enviar fotos al proveedor de IA. */
  ai_photo_consent?: boolean
}

interface Session {
  access: string
  refresh: string
  user: User
}

interface AuthState {
  access: string | null
  refresh: string | null
  user: User | null
  isAuthenticated: boolean
  setSession: (session: Session) => void
  setAccess: (access: string, refresh?: string) => void
  setUser: (user: User) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      access: null,
      refresh: null,
      user: null,
      isAuthenticated: false,
      setSession: ({ access, refresh, user }) => {
        // Sesión nueva, caché limpia: nada de la cuenta anterior sobrevive.
        queryClient.clear()
        set({ access, refresh, user, isAuthenticated: true })
      },
      setAccess: (access, refresh) =>
        set((s) => ({ access, refresh: refresh ?? s.refresh })),
      setUser: (user) => set({ user }),
      logout: () => {
        queryClient.clear()
        set({ access: null, refresh: null, user: null, isAuthenticated: false })
      },
    }),
    { name: 'latido-auth' },
  ),
)
