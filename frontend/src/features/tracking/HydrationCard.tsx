import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Droplets, Minus, Plus } from 'lucide-react'
import { addWater, deleteWater, useWater } from './api'

const GLASS_ML = 250

export function HydrationCard({ goalMl, date }: { goalMl: number; date: string }) {
  const queryClient = useQueryClient()
  const { data } = useWater(date)
  const entries = data ?? []
  const consumed = entries.reduce((a, e) => a + e.amount_ml, 0)

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['water', date] })
  const add = useMutation({ mutationFn: addWater, onSuccess: invalidate })
  const remove = useMutation({ mutationFn: deleteWater, onSuccess: invalidate })

  const pct = goalMl ? Math.min((consumed / goalMl) * 100, 100) : 0
  const litersConsumed = (consumed / 1000).toFixed(1)
  const litersGoal = (goalMl / 1000).toFixed(goalMl % 1000 === 0 ? 0 : 1)
  const glassesGoal = Math.round(goalMl / GLASS_ML)
  const glassesConsumed = Math.round(consumed / GLASS_ML)

  const removeLast = () => {
    const last = entries[entries.length - 1]
    if (last) remove.mutate(last.id)
  }

  return (
    <section className="mt-4 rounded-2xl border border-line bg-surface p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-sky-500/12 text-sky-500">
            <Droplets size={17} strokeWidth={2.25} />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink">Hidratación</h2>
            <p className="text-xs text-muted">
              {glassesConsumed} de {glassesGoal} vasos
            </p>
          </div>
        </div>
        <p className="display text-2xl font-semibold tabular-nums text-ink">
          {litersConsumed}
          <span className="text-base font-normal text-muted">/{litersGoal} L</span>
        </p>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full bg-sky-500 transition-[width] duration-300 ease-out-expo"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          onClick={removeLast}
          disabled={entries.length === 0 || remove.isPending}
          aria-label="Quitar un vaso"
          className="grid h-10 w-10 place-items-center rounded-full border border-line text-ink transition duration-200 ease-out-expo hover:bg-surface-2 active:scale-90 disabled:opacity-40"
        >
          <Minus size={18} strokeWidth={2.5} />
        </button>
        <button
          onClick={() => add.mutate({ date, amount_ml: GLASS_ML })}
          disabled={add.isPending}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500/12 py-2.5 font-semibold text-sky-600 transition duration-200 ease-out-expo hover:bg-sky-500/20 active:scale-[0.98] disabled:opacity-50"
        >
          <Plus size={17} strokeWidth={2.5} /> Vaso (250 ml)
        </button>
      </div>
    </section>
  )
}
