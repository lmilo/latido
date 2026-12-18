import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import * as authApi from '@/features/auth/api'
import { queryClient } from '@/lib/queryClient'
import { useAuthStore } from '@/stores/auth'
import { ConsentGate } from './ConsentGate'

vi.mock('@/features/auth/api')

const user = { id: 1, email: 'ana@example.com', full_name: 'Ana', date_joined: '2026-01-01' }

function renderGate() {
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <ConsentGate>
          <p>Mis datos de salud</p>
        </ConsentGate>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => vi.resetAllMocks())

it('sin autorización vigente no muestra datos y pide aceptar', async () => {
  useAuthStore.getState().setSession({ access: 'a', refresh: 'r', user: { ...user, consent_current: false } })
  vi.mocked(authApi.acceptConsent).mockResolvedValue({ ...user, consent_current: true })
  renderGate()

  expect(screen.queryByText('Mis datos de salud')).not.toBeInTheDocument()
  const boton = screen.getByRole('button', { name: 'Autorizo y continúo' })
  expect(boton).toBeDisabled()

  await userEvent.click(screen.getByRole('checkbox', { name: /Autorizo a Latido/ }))
  await userEvent.click(boton)

  expect(await screen.findByText('Mis datos de salud')).toBeInTheDocument()
  expect(useAuthStore.getState().user?.consent_current).toBe(true)
})

it('una sesión guardada sin el campo se confirma con el servidor', async () => {
  useAuthStore.getState().setSession({ access: 'a', refresh: 'r', user })
  vi.mocked(authApi.fetchMe).mockResolvedValue({ ...user, consent_current: true })
  renderGate()
  expect(await screen.findByText('Mis datos de salud')).toBeInTheDocument()
})
