import { describe, expect, it } from 'vitest'
import { queryClient } from '@/lib/queryClient'
import { useAuthStore } from './auth'

const ana = {
  access: 'a',
  refresh: 'r',
  user: { id: 1, email: 'ana@example.com', full_name: 'Ana', date_joined: '2026-01-01' },
}

describe('sesión y caché de datos', () => {
  it('cerrar sesión vacía la caché para que otra cuenta no vea datos ajenos', () => {
    useAuthStore.getState().setSession(ana)
    queryClient.setQueryData(['profile'], { current_weight_kg: '72.4' })
    queryClient.setQueryData(['meals', '2026-12-17'], [{ id: 1 }])

    useAuthStore.getState().logout()

    expect(queryClient.getQueryCache().getAll()).toHaveLength(0)
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })

  it('iniciar una sesión nueva descarta la caché previa', () => {
    queryClient.setQueryData(['profile'], { current_weight_kg: '72.4' })

    useAuthStore.getState().setSession({ ...ana, user: { ...ana.user, id: 2 } })

    expect(queryClient.getQueryData(['profile'])).toBeUndefined()
  })
})
