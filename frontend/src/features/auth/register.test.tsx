import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { useAuthStore } from '@/stores/auth'
import * as authApi from './api'
import { RegisterPage } from './RegisterPage'

vi.mock('./api')

beforeEach(() => {
  useAuthStore.getState().logout()
  vi.resetAllMocks()
})

it('el registro guarda la sesión y lleva al inicio', async () => {
  vi.mocked(authApi.register).mockResolvedValue({
    access: 'a',
    refresh: 'r',
    user: {
      id: 2,
      email: 'ana@example.com',
      full_name: 'Ana Pérez',
      date_joined: '2026-01-01',
      consent_current: true,
    },
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/registro']}>
        <Routes>
          <Route path="/registro" element={<RegisterPage />} />
          <Route path="/" element={<p>Inicio</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  await userEvent.type(screen.getByLabelText('Nombre completo'), 'Ana Pérez')
  await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com')
  await userEvent.type(screen.getByLabelText('Contraseña'), 'ClaveSegura123')
  const crear = screen.getByRole('button', { name: 'Crear cuenta' })
  // Sin la autorización de datos de salud (Ley 1581) no se puede crear la cuenta.
  expect(crear).toBeDisabled()
  await userEvent.click(screen.getByRole('checkbox', { name: /Autorizo a Latido/ }))
  await userEvent.click(crear)
  expect(await screen.findByText('Inicio')).toBeInTheDocument()
  expect(useAuthStore.getState().isAuthenticated).toBe(true)
  expect(vi.mocked(authApi.register).mock.calls[0][0]).toMatchObject({
    email: 'ana@example.com',
    accepts_health_data: true,
  })
})
