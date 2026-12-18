import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { useAuthStore } from '@/stores/auth'
import * as authApi from './api'
import { parseAuthError } from './authError'
import { LoginPage } from './LoginPage'

vi.mock('./api')

const session = {
  access: 'a',
  refresh: 'r',
  user: {
    id: 1,
    email: 'ana@example.com',
    full_name: 'Ana',
    date_joined: '2026-01-01',
    consent_current: true,
  },
}

function renderApp(initial = '/privado') {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <MemoryRouter initialEntries={[initial]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/privado" element={<ProtectedRoute><p>Zona privada</p></ProtectedRoute>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  useAuthStore.getState().logout()
  vi.resetAllMocks()
})

describe('flujo de acceso', () => {
  it('sin sesión, la ruta privada redirige al login', () => {
    renderApp()
    expect(screen.getByText('Bienvenido de vuelta')).toBeInTheDocument()
    expect(screen.queryByText('Zona privada')).not.toBeInTheDocument()
  })

  it('con credenciales válidas entra a la ruta que pidió', async () => {
    vi.mocked(authApi.login).mockResolvedValue(session)
    renderApp()
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'ClaveSegura123')
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect(await screen.findByText('Zona privada')).toBeInTheDocument()
    expect(vi.mocked(authApi.login).mock.calls[0][0]).toEqual({
      email: 'ana@example.com',
      password: 'ClaveSegura123',
    })
  })

  it('con credenciales inválidas muestra el error y no entra', async () => {
    const err = new AxiosError('x', '401', undefined, undefined, {
      status: 401, data: { detail: 'Credenciales incorrectas.' }, statusText: '', headers: {}, config: {} as never,
    })
    vi.mocked(authApi.login).mockRejectedValue(err)
    renderApp()
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'mala')
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Credenciales incorrectas.'))
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })
})

describe('parseAuthError', () => {
  it('sin respuesta del servidor pide revisar la conexión', () => {
    expect(parseAuthError(new Error('red'))).toMatch(/conect/)
  })

  it('un 429 explica cuánto esperar', () => {
    const error = new AxiosError('Too Many Requests', '429', undefined, undefined, {
      status: 429,
      statusText: 'Too Many Requests',
      data: { detail: 'Solicitud fue regulada (throttled).' },
      headers: { 'retry-after': '1200' },
      config: {} as never,
    })
    expect(parseAuthError(error)).toBe(
      'Demasiados intentos seguidos. Por seguridad, espera unos 20 minutos y vuelve a intentar.',
    )
  })
})
