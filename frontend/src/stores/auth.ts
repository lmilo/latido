import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface User {
  id: number
  email: string
  full_name: string
  date_joined: string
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
  setAccess: (access: string) => void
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
      setSession: ({ access, refresh, user }) =>
        set({ access, refresh, user, isAuthenticated: true }),
      setAccess: (access) => set({ access }),
      setUser: (user) => set({ user }),
      logout: () =>
        set({ access: null, refresh: null, user: null, isAuthenticated: false }),
    }),
    { name: 'saludable-auth' },
  ),
)
