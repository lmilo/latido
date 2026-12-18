import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import * as authApi from '@/features/auth/api'
import { queryClient } from '@/lib/queryClient'
import { useAuthStore } from '@/stores/auth'
import * as mealsApi from './api'
import { PhotoMealPage } from './PhotoMealPage'
import * as photoApi from './photoApi'
import type { Food } from './types'

vi.mock('@/lib/image', () => ({ shrinkPhoto: vi.fn(async (f: Blob) => f) }))
vi.mock('@/features/auth/api')
vi.mock('./api', async (orig) => ({
  ...(await orig<typeof import('./api')>()),
  createMeal: vi.fn(async () => ({})),
  todayLocal: () => '2026-12-17',
  useFoodSearch: () => ({ foods: [], isLoading: false, isFetchingOff: false }),
}))
vi.mock('./photoApi', async (orig) => ({
  ...(await orig<typeof import('./photoApi')>()),
  analyzePhoto: vi.fn(),
}))

const food = (id: number, name: string, kcal: number): Food => ({
  id, name, brand: '', source: 'local', energy_kcal_100g: String(kcal),
  protein_100g: '0', carbs_100g: '0', fat_100g: '0', serving_g: null, is_curated: true,
})
const user = { id: 1, email: 'ana@example.com', full_name: 'Ana', date_joined: '2026-01-01', consent_current: true }

function renderPage() {
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/registrar/foto']}>
        <Routes>
          <Route path="/registrar/foto" element={<PhotoMealPage />} />
          <Route path="/" element={<p>Inicio</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function subirFoto() {
  const input = document.querySelector('input[type=file]') as HTMLInputElement
  await userEvent.upload(input, new File(['x'], 'plato.jpg', { type: 'image/jpeg' }))
}

beforeEach(() => {
  vi.clearAllMocks()
  URL.createObjectURL = vi.fn(() => 'blob:foto')
  URL.revokeObjectURL = vi.fn()
})

it('pide una autorización aparte que dice a quién va la foto', async () => {
  useAuthStore.getState().setSession({ access: 'a', refresh: 'r', user: { ...user, ai_photo_consent: false } })
  vi.mocked(authApi.setAiPhotoConsent).mockResolvedValue({ ...user, ai_photo_consent: true })
  renderPage()

  expect(screen.getByText(/Gemini, de Google/)).toBeInTheDocument()
  expect(screen.getByText(/pueden verlas/)).toBeInTheDocument()
  const autorizo = screen.getByRole('button', { name: 'Autorizo y sigo' })
  expect(autorizo).toBeDisabled()
  expect(screen.getByRole('link', { name: 'Registrar a mano' })).toHaveAttribute('href', '/registrar')

  await userEvent.click(screen.getByRole('checkbox'))
  await userEvent.click(autorizo)
  expect(authApi.setAiPhotoConsent).toHaveBeenCalledWith(true)
  expect(await screen.findByText('Toma o elige una foto de tu plato')).toBeInTheDocument()
})

it('sugiere, deja corregir y guarda solo lo confirmado', async () => {
  useAuthStore.getState().setSession({ access: 'a', refresh: 'r', user: { ...user, ai_photo_consent: true } })
  vi.mocked(photoApi.analyzePhoto).mockResolvedValue({
    provider: 'fake',
    items: [
      { name: 'Arroz blanco', grams: 150, grams_low: 120, grams_high: 180, candidates: [food(1, 'Arroz blanco cocido', 130)], kcal_low: 156, kcal_high: 234 },
      { name: 'Pechuga de pollo', grams: 120, grams_low: 100, grams_high: 150, candidates: [food(2, 'Pollo asado', 165), food(3, 'Pollo frito', 250)], kcal_low: 165, kcal_high: 248 },
      { name: 'Ají casero', grams: 20, grams_low: 10, grams_high: 30, candidates: [], kcal_low: null, kcal_high: null },
    ],
  })
  renderPage()
  await subirFoto()

  expect(await screen.findByText('Revisa lo que vimos')).toBeInTheDocument()
  // 150 g × 1,30 + 120 g × 1,65 = 195 + 198
  expect(screen.getByText('≈ 393 kcal')).toBeInTheDocument()
  // Sin alimento en la base no se puede incluir hasta buscarlo.
  expect(screen.getByRole('checkbox', { name: 'Incluir Ají casero' })).toBeDisabled()

  const pollo = screen.getByText('Vimos: Pechuga de pollo').closest('li')!
  await userEvent.click(within(pollo).getByRole('button', { name: 'Pollo frito' }))
  const gramos = within(pollo).getByLabelText('Gramos')
  await userEvent.clear(gramos)
  await userEvent.type(gramos, '100')
  // 195 + 100 g × 2,50
  expect(screen.getByText('≈ 445 kcal')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('checkbox', { name: 'Incluir Arroz blanco' }))
  await userEvent.click(screen.getByRole('button', { name: 'Cena' }))
  await userEvent.click(screen.getByRole('button', { name: 'Guardar 1 alimento' }))

  expect(await screen.findByText('Inicio')).toBeInTheDocument()
  expect(mealsApi.createMeal).toHaveBeenCalledTimes(1)
  expect(mealsApi.createMeal).toHaveBeenCalledWith({
    date: '2026-12-17', meal_type: 'cena', food_id: 3, quantity_g: '100',
  })
})

it('si el servidor dice que falta la autorización, vuelve a pedirla', async () => {
  useAuthStore.getState().setSession({ access: 'a', refresh: 'r', user: { ...user, ai_photo_consent: true } })
  vi.mocked(photoApi.analyzePhoto).mockRejectedValue(
    new AxiosError('Forbidden', '403', undefined, undefined, {
      status: 403, statusText: 'Forbidden', headers: {}, config: {} as never,
      data: { detail: 'Autoriza el envío de fotos para usar esta función.', code: 'ai_photo_consent_required' },
    }),
  )
  renderPage()
  await subirFoto()
  expect(await screen.findByText('Antes de tu primera foto')).toBeInTheDocument()
  // Es otra finalidad: la autorización de datos de salud sigue vigente.
  expect(useAuthStore.getState().user?.consent_current).toBe(true)
})

it('una foto sin comida lo dice y ofrece alternativas', async () => {
  useAuthStore.getState().setSession({ access: 'a', refresh: 'r', user: { ...user, ai_photo_consent: true } })
  vi.mocked(photoApi.analyzePhoto).mockResolvedValue({ provider: 'fake', items: [] })
  renderPage()
  await subirFoto()
  expect(await screen.findByText(/No reconocimos comida/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'regístrala a mano' })).toBeInTheDocument()
})
