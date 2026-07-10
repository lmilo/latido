import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Dumbbell, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ACTIVITY_ICON, ACTIVITY_LABEL } from './activities'
import { deleteExercise, useExercises } from './api'

export function TodayActivity({ date }: { date: string }) {
  const queryClient = useQueryClient()
  const { data: exercises } = useExercises(date)
  const remove = useMutation({
    mutationFn: deleteExercise,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['exercises', date] }),
  })

  const entries = exercises ?? []
  const burned = entries.reduce((a, e) => a + e.calories_kcal, 0)

  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Actividad de hoy</h2>
        <Link to="/ejercicio" className="text-sm font-semibold text-brand-strong transition hover:underline">
          Registrar
        </Link>
      </div>

      {entries.length === 0 ? (
        <Link
          to="/ejercicio"
          className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line bg-surface/60 px-4 py-8 text-center transition hover:border-brand/50 active:scale-[0.99]"
        >
          <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-brand-strong">
            <Dumbbell size={20} strokeWidth={2} />
          </span>
          <span className="text-sm font-medium text-ink">Registra tu actividad</span>
          <span className="text-xs text-muted">Estima las calorías que quemas</span>
        </Link>
      ) : (
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-ink">Ejercicio</span>
            <span className="text-xs font-medium tabular-nums text-muted">{burned} kcal quemadas</span>
          </div>
          <ul className="divide-y divide-line/60">
            {entries.map((e) => {
              const Icon = ACTIVITY_ICON[e.activity_type]
              return (
                <li key={e.id} className="flex items-center gap-3 py-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-brand-strong">
                    <Icon size={16} strokeWidth={2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">
                      {ACTIVITY_LABEL[e.activity_type]}
                    </p>
                    <p className="text-xs text-muted">
                      {e.duration_min} min · {e.calories_kcal} kcal
                    </p>
                  </div>
                  <button
                    onClick={() => remove.mutate(e.id)}
                    aria-label="Eliminar"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-terracotta/10 hover:text-terracotta active:scale-90"
                  >
                    <Trash2 size={16} strokeWidth={2} />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
