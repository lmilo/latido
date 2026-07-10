import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Minus, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { createMeal, todayLocal } from './api'
import { MEAL_TYPES, defaultMealType } from './mealTypes'
import type { Food, MealType } from './types'

export function PortionSheet({
  food,
  onClose,
  onLogged,
}: {
  food: Food
  onClose: () => void
  onLogged: () => void
}) {
  const queryClient = useQueryClient()
  const date = todayLocal()
  const [mealType, setMealType] = useState<MealType>(defaultMealType())
  const [grams, setGrams] = useState<number>(food.serving_g ?? 100)

  const kcal = Math.round((Number(food.energy_kcal_100g) * grams) / 100)

  const mutation = useMutation({
    mutationFn: createMeal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meals', date] })
      onLogged()
    },
  })

  const step = (delta: number) => setGrams((g) => Math.max(5, g + delta))

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center">
      <button
        aria-label="Cerrar"
        onClick={onClose}
        className="animate-fade absolute inset-0 bg-black/40 backdrop-blur-sm"
      />
      <div className="animate-sheet relative w-full max-w-md rounded-t-4xl border border-line bg-surface p-5 pb-8 shadow-lift">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />

        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate font-semibold text-ink">{food.name}</h2>
            {food.brand && <p className="truncate text-sm text-muted">{food.brand}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface-2 active:scale-90"
          >
            <X size={18} strokeWidth={2.25} />
          </button>
        </div>

        <div className="mb-5 grid grid-cols-4 gap-2">
          {MEAL_TYPES.map((m) => (
            <button
              key={m.value}
              onClick={() => setMealType(m.value)}
              className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs font-medium transition duration-200 ease-out-expo active:scale-[0.96] ${
                mealType === m.value
                  ? 'border-brand bg-brand-soft text-brand-strong'
                  : 'border-line text-muted hover:text-ink'
              }`}
            >
              <m.icon size={17} strokeWidth={2} />
              {m.label}
            </button>
          ))}
        </div>

        <div className="mb-5 flex items-center justify-center gap-4">
          <button
            onClick={() => step(-10)}
            aria-label="Menos"
            className="grid h-11 w-11 place-items-center rounded-full border border-line text-ink transition active:scale-90"
          >
            <Minus size={18} strokeWidth={2.5} />
          </button>
          <label className="flex items-baseline gap-2">
            <input
              type="number"
              inputMode="numeric"
              value={grams}
              min={5}
              onChange={(e) => setGrams(Math.max(0, Number(e.target.value)))}
              className="display w-28 border-0 bg-transparent text-center text-4xl font-semibold tabular-nums text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
            <span className="text-lg font-medium text-muted">g</span>
          </label>
          <button
            onClick={() => step(10)}
            aria-label="Más"
            className="grid h-11 w-11 place-items-center rounded-full border border-line text-ink transition active:scale-90"
          >
            <Plus size={18} strokeWidth={2.5} />
          </button>
        </div>

        <p className="mb-5 text-center text-sm text-muted">
          <span className="display text-2xl font-semibold text-ink">{kcal}</span> kcal
        </p>

        <button
          onClick={() => mutation.mutate({ date, meal_type: mealType, food_id: food.id, quantity_g: String(grams) })}
          disabled={mutation.isPending || grams <= 0}
          className="w-full rounded-xl bg-brand-strong px-4 py-3 font-semibold text-on-brand shadow-soft transition duration-200 ease-out-expo hover:brightness-[1.06] active:scale-[0.98] disabled:opacity-50"
        >
          {mutation.isPending ? 'Agregando…' : 'Agregar al día'}
        </button>
      </div>
    </div>
  )
}
