import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import type { MealEntry } from '@/features/nutrition/types'
import { formatKcal, formatLongDate } from '@/lib/format'
import { queryClient } from '@/lib/queryClient'
import { PlanCard } from './PlanCard'
import type { Plan } from './types'

const plan: Plan = {
  date: '2026-12-17',
  target_kcal: 2325,
  range: { low: 2230, high: 2430 },
  exercise: { kcal_logged: 300, credit_pct: 50, credit_kcal: 150 },
  target_with_exercise: 2475,
  meals: [
    { meal_type: 'desayuno', share_pct: 25, count: 1, kcal_low: 560, kcal_high: 610 },
    { meal_type: 'almuerzo', share_pct: 35, count: 1, kcal_low: 780, kcal_high: 850 },
    { meal_type: 'cena', share_pct: 25, count: 1, kcal_low: 560, kcal_high: 610 },
    { meal_type: 'snack', share_pct: 15, count: 2, kcal_low: 330, kcal_high: 360 },
  ],
  projection: null,
  week: {
    start: '2026-12-11',
    end: '2026-12-17',
    days_logged: 5,
    avg_kcal: 1980,
    weight_change_kg: -0.6,
    weight_from: '2026-12-10',
    weight_to: '2026-12-17',
    expected_change_kg: -0.5,
  },
}

const meal = (meal_type: MealEntry['meal_type'], kcal: string) =>
  ({ id: Math.random(), meal_type, kcal }) as unknown as MealEntry

function renderCard(unit: 'kg' | 'lb' = 'kg', p: Plan = plan) {
  return render(
    <MemoryRouter>
      <PlanCard plan={p} meals={[meal('almuerzo', '300'), meal('almuerzo', '120.4')]} unit={unit} />
    </MemoryRouter>,
  )
}

it('formatea cifras y fechas en es-CO', () => {
  expect(formatKcal(2430)).toBe('2.430')
  expect(formatKcal(1625.6)).toBe('1.626')
  expect(formatLongDate('2026-05-25')).toBe('25 de mayo de 2026')
})

it('muestra el rango, el ejercicio y lo que llevas en cada comida', () => {
  renderCard()
  expect(screen.getByRole('heading', { name: 'Tu plan de hoy' })).toBeInTheDocument()
  expect(screen.getByText(/2\.230–2\.430/)).toBeInTheDocument()
  expect(screen.getByText(/150 kcal/)).toBeInTheDocument()
  expect(screen.getByText(/50 % de 300/)).toBeInTheDocument()
  expect(screen.getByText('llevas 420')).toBeInTheDocument()
  expect(screen.getAllByText('sin registrar')).toHaveLength(3)
  expect(screen.getByText('Snacks (2)')).toBeInTheDocument()
})

it('resume la semana en la unidad de la persona', () => {
  renderCard('lb')
  expect(screen.getByText(/5 de 7 días · promedio 1\.980 kcal/)).toBeInTheDocument()
  // −0,6 kg ≈ −1,3 lb; ritmo −0,5 kg ≈ −1,1 lb.
  expect(screen.getByText('−1,3 lb')).toBeInTheDocument()
  expect(screen.getByText(/10 de diciembre de 2026 \(tu ritmo es −1,1 lb por semana\)/)).toBeInTheDocument()
})

it('sin pesos ni ejercicio invita a registrar sin inventar cifras', () => {
  renderCard('kg', {
    ...plan,
    exercise: { kcal_logged: 0, credit_pct: 50, credit_kcal: 0 },
    week: { ...plan.week, days_logged: 0, avg_kcal: null, weight_change_kg: null, weight_from: null },
  })
  expect(screen.queryByText(/por\s+tu ejercicio/)).not.toBeInTheDocument()
  expect(screen.getByText('Aún no hay comidas registradas esta semana.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Registra tu peso' })).toHaveAttribute('href', '/peso')
})

it('cualquier registro nuevo deja el plan para recargar', async () => {
  queryClient.setQueryData(['profile', 'plan', '2026-12-17'], plan)
  await queryClient.getMutationCache().build(queryClient, { mutationFn: async () => 'ok' }).execute(undefined)
  expect(queryClient.getQueryState(['profile', 'plan', '2026-12-17'])?.isInvalidated).toBe(true)
})
