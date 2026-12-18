import { Dumbbell, Scale } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MEAL_TYPES } from '@/features/nutrition/mealTypes'
import type { MealEntry, MealType } from '@/features/nutrition/types'
import type { WeightUnit } from '@/features/profile/types'
import { formatDecimal, formatKcal, formatLongDate } from '@/lib/format'
import { fromKg } from '@/lib/units'
import type { Plan } from './types'

const META = Object.fromEntries(MEAL_TYPES.map((m) => [m.value, m])) as Record<
  MealType,
  (typeof MEAL_TYPES)[number]
>

const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${formatDecimal(Math.abs(n))}`

/** Plan del día: rango de kcal, reparto por comida con lo que llevas en cada
 * una, y el avance de los últimos 7 días. */
export function PlanCard({
  plan,
  meals,
  unit,
}: {
  plan: Plan
  meals: MealEntry[]
  unit: WeightUnit
}) {
  const consumedBy = meals.reduce<Partial<Record<MealType, number>>>((acc, m) => {
    acc[m.meal_type] = (acc[m.meal_type] ?? 0) + Number(m.kcal)
    return acc
  }, {})
  const { exercise } = plan

  return (
    <section
      aria-labelledby="plan-titulo"
      className="mt-6 rounded-2xl border border-line bg-surface p-5 shadow-soft"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="plan-titulo" className="text-sm font-semibold text-ink">
          Tu plan de hoy
        </h2>
        <Link
          to="/ajustes"
          className="text-xs font-semibold text-brand-strong underline-offset-2 hover:underline"
        >
          Ajustar
        </Link>
      </div>

      <p className="display mt-2 text-3xl font-semibold tabular-nums text-ink">
        {formatKcal(plan.range.low)}–{formatKcal(plan.range.high)}
        <span className="text-base font-normal text-muted"> kcal al día</span>
      </p>
      {exercise.credit_kcal > 0 && (
        <p className="mt-1.5 flex items-start gap-1.5 text-sm text-muted">
          <Dumbbell size={15} strokeWidth={2} className="mt-0.5 shrink-0 text-brand-strong" />
          <span>
            Hoy suman <strong className="font-semibold text-ink">{formatKcal(exercise.credit_kcal)} kcal</strong> por
            tu ejercicio ({exercise.credit_pct} % de {formatKcal(exercise.kcal_logged)}).
          </span>
        </p>
      )}

      <ul className="mt-4 divide-y divide-line">
        {plan.meals.map((m) => {
          const meta = META[m.meal_type]
          const consumed = consumedBy[m.meal_type] ?? 0
          const pct = Math.min((consumed / m.kcal_high) * 100, 100)
          return (
            <li key={m.meal_type} className="flex items-center gap-3 py-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-strong">
                <meta.icon size={16} strokeWidth={2.25} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-medium text-ink">
                    {m.count > 1 ? `${meta.label}s (${m.count})` : meta.label}
                  </p>
                  <p className="text-sm tabular-nums text-muted">
                    {formatKcal(m.kcal_low)}–{formatKcal(m.kcal_high)} kcal
                  </p>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-20 text-right text-xs tabular-nums text-muted">
                    {consumed > 0 ? `llevas ${formatKcal(consumed)}` : 'sin registrar'}
                  </span>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      <WeekSummary week={plan.week} unit={unit} />
    </section>
  )
}

function WeekSummary({ week, unit }: { week: Plan['week']; unit: WeightUnit }) {
  const change = week.weight_change_kg === null ? null : fromKg(week.weight_change_kg, unit)
  const expected = fromKg(week.expected_change_kg, unit)

  return (
    <div className="mt-2 border-t border-line pt-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Últimos 7 días</h3>
      <p className="mt-2 text-sm text-ink">
        {week.days_logged === 0
          ? 'Aún no hay comidas registradas esta semana.'
          : `Registraste comidas ${week.days_logged} de 7 días · promedio ${formatKcal(week.avg_kcal ?? 0)} kcal.`}
      </p>
      <p className="mt-1.5 flex items-start gap-1.5 text-sm text-muted">
        <Scale size={15} strokeWidth={2} className="mt-0.5 shrink-0" />
        {change !== null && week.weight_from ? (
          <span>
            Peso: <strong className="font-semibold text-ink">{signed(change)} {unit}</strong> desde el{' '}
            {formatLongDate(week.weight_from)}
            {expected !== 0 && ` (tu ritmo es ${signed(expected)} ${unit} por semana)`}.
          </span>
        ) : (
          <span>
            <Link to="/peso" className="font-semibold text-brand-strong underline-offset-2 hover:underline">
              Registra tu peso
            </Link>{' '}
            una vez por semana para ver tu avance.
          </span>
        )}
      </p>
    </div>
  )
}
