import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as http from '@/lib/api'
import { useAuthStore } from '@/stores/auth'
import { signOut } from './api'

const session = {
  access: 'a',
  refresh: 'r-1',
  user: { id: 1, email: 'ana@example.com', full_name: 'Ana', date_joined: '2026-01-01' },
}

beforeEach(() => {
  vi.restoreAllMocks()
  useAuthStore.getState().setSession(session)
})

describe('cerrar sesión', () => {
  it('revoca el refresh en el servidor y limpia la sesión local', async () => {
    const revoke = vi.spyOn(http, 'revokeRefresh').mockResolvedValue()
    await signOut()
    expect(revoke).toHaveBeenCalledWith('r-1')
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })

  it('si el servidor no responde, la sesión local se cierra igual', async () => {
    vi.spyOn(http, 'revokeRefresh').mockRejectedValue(new Error('sin red'))
    await signOut()
    expect(useAuthStore.getState().refresh).toBeNull()
  })
})

describe('renovación del token', () => {
  it('guarda el refresh rotado que devuelve el servidor', () => {
    useAuthStore.getState().setAccess('a-2', 'r-2')
    expect(useAuthStore.getState()).toMatchObject({ access: 'a-2', refresh: 'r-2' })
  })

  it('sin refresh nuevo conserva el anterior', () => {
    useAuthStore.getState().setAccess('a-3')
    expect(useAuthStore.getState().refresh).toBe('r-1')
  })
})
