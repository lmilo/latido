import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProfile } from '@/features/profile/api'
import { todayLocal } from '@/lib/date'
import { ACTIVITIES, estimateKcal } from './activities'
import { createExercise } from './api'
import type { ActivityType } from './types'

export function ExercisePage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: profile } = useProfile()
  const weightKg = Number(profile?.current_weight_kg ?? 70)

  const [selected, setSelected] = useState<ActivityType | null>(null)
  const [minutes, setMinutes] = useState(30)

  const meta = ACTIVITIES.find((a) => a.value === selected)
  const kcal = meta ? estimateKcal(meta.met, weightKg, minutes) : 0

  const save = useMutation({
    mutationFn: createExercise,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exercises', todayLocal()] })
      navigate('/')
    },
  })

  return (
    <div className="mx-auto max-w-xl px-4 pb-40 pt-5">
      <header className="mb-5 flex items-center gap-2">
        <button
          onClick={() => navigate('/')}
          aria-label="Volver"
          className="grid h-10 w-10 place-items-center rounded-full text-muted transition duration-200 ease-out-expo hover:bg-surface-2 hover:text-ink active:scale-[0.92]"
        >
          <ArrowLeft size={20} strokeWidth={2.25} />
        </button>
        <h1 className="display text-2xl font-semibold text-ink">Registrar ejercicio</h1>
      </header>

      <div className="grid grid-cols-3 gap-3">
        {ACTIVITIES.map((a, i) => (
          <button
            key={a.value}
            onClick={() => setSelected(a.value)}
            style={{ animationDelay: `${Math.min(i, 9) * 30}ms` }}
            className={`animate-rise flex flex-col items-center gap-2 rounded-2xl border p-3 transition duration-200 ease-out-expo active:scale-[0.97] ${
              selected === a.value
                ? 'border-brand bg-brand-soft text-brand-strong shadow-soft'
                : 'border-line bg-surface text-ink hover:border-brand/40'
            }`}
          >
            <a.icon size={22} strokeWidth={2} />
            <span className="text-xs font-medium">{a.label}</span>
          </button>
        ))}
      </div>

      {selected && (
        <div className="animate-fade fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 px-4 py-4 backdrop-blur">
          <div className="mx-auto max-w-xl">
            <div className="mb-3 flex items-center justify-center gap-4">
              <button
                onClick={() => setMinutes((m) => Math.max(5, m - 5))}
                aria-label="Menos"
                className="grid h-10 w-10 place-items-center rounded-full border border-line text-ink transition active:scale-90"
              >
                <Minus size={18} strokeWidth={2.5} />
              </button>
              <div className="text-center">
                <p className="display text-3xl font-semibold tabular-nums text-ink">
                  {minutes}
                  <span className="text-base font-normal text-muted"> min</span>
                </p>
                <p className="text-xs text-muted">≈ {kcal} kcal</p>
              </div>
              <button
                onClick={() => setMinutes((m) => m + 5)}
                aria-label="Más"
                className="grid h-10 w-10 place-items-center rounded-full border border-line text-ink transition active:scale-90"
              >
                <Plus size={18} strokeWidth={2.5} />
              </button>
            </div>
            <button
              onClick={() =>
                save.mutate({ date: todayLocal(), activity_type: selected, duration_min: minutes })
              }
              disabled={save.isPending}
              className="w-full rounded-xl bg-brand-strong px-4 py-3 font-semibold text-on-brand shadow-soft transition duration-200 ease-out-expo hover:brightness-[1.06] active:scale-[0.98] disabled:opacity-50"
            >
              {save.isPending ? 'Agregando…' : 'Agregar al día'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
