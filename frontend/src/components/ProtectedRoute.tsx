import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ConsentGate } from '@/features/legal/ConsentGate'
import { useAuthStore } from '@/stores/auth'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <ConsentGate>{children}</ConsentGate>
}
