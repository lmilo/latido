import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2, UtensilsCrossed } from 'lucide-react'
import { Link } from 'react-router-dom'
import { deleteMeal } from './api'
import { MEAL_TYPES } from './mealTypes'
import type { MealEntry } from './types'

export function TodayMeals({ meals, date }: { meals: MealEntry[]; date: string }) {
  const queryClient = useQueryClient()
  const remove = useMutation({
    mutationFn: deleteMeal,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['meals', date] }),
  })

  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Comidas de hoy</h2>
        <Link
          to="/registrar"
          className="text-sm font-semibold text-brand-strong transition hover:underline"
        >
          Registrar
        </Link>
      </div>

      {meals.length === 0 ? (
        <Link
          to="/registrar"
          className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line bg-surface/60 px-4 py-8 text-center transition hover:border-brand/50 active:scale-[0.99]"
        >
          <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-brand-strong">
            <UtensilsCrossed size={20} strokeWidth={2} />
          </span>
          <span className="text-sm font-medium text-ink">Registra tu primera comida</span>
          <span className="text-xs text-muted">Busca un plato latino o un producto</span>
        </Link>
      ) : (
        <div className="space-y-4">
          {MEAL_TYPES.map((mt) => {
            const group = meals.filter((m) => m.meal_type === mt.value)
            if (group.length === 0) return null
            const kcal = Math.round(group.reduce((a, m) => a + Number(m.kcal), 0))
            return (
              <div key={mt.value} className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
                <div className="mb-2 flex items-center gap-2">
                  <mt.icon size={15} strokeWidth={2.25} className="text-brand-strong" />
                  <h3 className="flex-1 text-sm font-semibold text-ink">{mt.label}</h3>
                  <span className="text-xs font-medium tabular-nums text-muted">{kcal} kcal</span>
                </div>
                <ul className="divide-y divide-line/60">
                  {group.map((m) => (
                    <li key={m.id} className="flex items-center gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{m.food.name}</p>
                        <p className="text-xs text-muted">
                          {Number(m.quantity_g)} g · {Math.round(Number(m.kcal))} kcal
                        </p>
                      </div>
                      <button
                        onClick={() => remove.mutate(m.id)}
                        aria-label={`Eliminar ${m.food.name}`}
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-terracotta/10 hover:text-terracotta active:scale-90"
                      >
                        <Trash2 size={16} strokeWidth={2} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
