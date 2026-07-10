import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, Trash2, TrendingDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProfile } from '@/features/profile/api'
import { todayLocal } from '@/lib/date'
import { fromKg, toKg } from '@/lib/units'
import { createWeight, deleteWeight, useWeights } from './api'
import { WeightChart } from './WeightChart'

const round1 = (n: number) => Math.round(n * 10) / 10

export function WeightPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: profile } = useProfile()
  const { data: weights } = useWeights()

  const unit = profile?.weight_unit ?? 'kg'
  const logs = weights ?? []
  const latestKg = logs.length ? Number(logs[logs.length - 1].weight_kg) : Number(profile?.current_weight_kg ?? 70)

  const [value, setValue] = useState('')
  const [touched, setTouched] = useState(false)
  const [saved, setSaved] = useState(false)

  // Prefill con el último peso una vez cargados los datos (si no lo han tocado).
  useEffect(() => {
    if (!touched) setValue(String(round1(fromKg(latestKg, unit))))
  }, [latestKg, unit, touched])

  const save = useMutation({
    mutationFn: createWeight,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['weights'] })
      queryClient.invalidateQueries({ queryKey: ['profile'] })
      setSaved(true)
    },
  })
  const remove = useMutation({
    mutationFn: deleteWeight,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['weights'] })
      queryClient.invalidateQueries({ queryKey: ['profile'] })
    },
  })

  const onSave = () => {
    const n = Number(value)
    if (!n || n <= 0) return
    save.mutate({ date: todayLocal(), weight_kg: toKg(n, unit).toFixed(1) })
  }

  const points = logs.map((l) => ({ date: l.date, kg: Number(l.weight_kg) }))
  const targetKg = profile?.target_weight_kg ? Number(profile.target_weight_kg) : null
  const first = points.length ? fromKg(points[0].kg, unit) : null
  const current = points.length ? fromKg(points[points.length - 1].kg, unit) : null
  const delta = first != null && current != null ? round1(current - first) : null

  return (
    <div className="mx-auto max-w-xl px-4 pb-20 pt-5">
      <header className="mb-5 flex items-center gap-2">
        <button
          onClick={() => navigate('/')}
          aria-label="Volver"
          className="grid h-10 w-10 place-items-center rounded-full text-muted transition duration-200 ease-out-expo hover:bg-surface-2 hover:text-ink active:scale-[0.92]"
        >
          <ArrowLeft size={20} strokeWidth={2.25} />
        </button>
        <h1 className="display text-2xl font-semibold text-ink">Tu peso</h1>
      </header>

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-soft">
        {points.length > 0 ? (
          <>
            <div className="mb-3 flex items-end justify-between">
              <div>
                <p className="display text-4xl font-semibold tabular-nums text-ink">
                  {current}
                  <span className="text-lg text-muted"> {unit}</span>
                </p>
                <p className="text-xs text-muted">Peso actual</p>
              </div>
              {delta != null && delta !== 0 && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    delta < 0 ? 'bg-brand-soft text-brand-strong' : 'bg-terracotta/12 text-terracotta'
                  }`}
                >
                  <TrendingDown size={13} strokeWidth={2.5} className={delta > 0 ? 'rotate-180' : ''} />
                  {delta > 0 ? '+' : ''}
                  {delta} {unit}
                </span>
              )}
            </div>
            <WeightChart points={points} targetKg={targetKg} unit={unit} />
          </>
        ) : (
          <div className="py-8 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
              <TrendingDown size={22} strokeWidth={2} />
            </div>
            <p className="text-sm text-muted">Registra tu peso para ver tu tendencia.</p>
          </div>
        )}
      </section>

      <section className="mt-4 rounded-2xl border border-line bg-surface p-4 shadow-soft">
        <label className="mb-2 block text-sm font-semibold text-ink">¿Cuánto pesas hoy?</label>
        <div className="flex items-center gap-3">
          <div className="flex flex-1 items-baseline gap-2 rounded-xl border border-line bg-surface-2/60 px-3 py-2.5">
            <input
              type="number"
              inputMode="decimal"
              value={value}
              min={0}
              step={0.1}
              onChange={(e) => {
                setValue(e.target.value)
                setTouched(true)
                setSaved(false)
              }}
              className="w-full border-0 bg-transparent text-lg font-semibold tabular-nums text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
            <span className="text-sm text-muted">{unit}</span>
          </div>
          <button
            onClick={onSave}
            disabled={save.isPending}
            className="flex items-center gap-1.5 rounded-xl bg-brand-strong px-5 py-2.5 font-semibold text-on-brand shadow-soft transition duration-200 ease-out-expo hover:brightness-[1.06] active:scale-[0.97] disabled:opacity-50"
          >
            {saved ? <Check size={16} strokeWidth={2.5} /> : null}
            {saved ? 'Guardado' : save.isPending ? '…' : 'Guardar'}
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">Se guarda un registro por día; recalcula tus métricas.</p>
      </section>

      {logs.length > 0 && (
        <section className="mt-4">
          <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted">Historial</h2>
          <div className="divide-y divide-line/60 rounded-2xl border border-line bg-surface px-4 shadow-soft">
            {[...logs].reverse().map((l) => (
              <div key={l.id} className="flex items-center gap-3 py-3">
                <span className="flex-1 text-sm text-ink">
                  {new Date(`${l.date}T00:00:00`).toLocaleDateString('es-CO', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  })}
                </span>
                <span className="text-sm font-semibold tabular-nums text-ink">
                  {round1(fromKg(Number(l.weight_kg), unit))} {unit}
                </span>
                <button
                  onClick={() => remove.mutate(l.id)}
                  aria-label="Eliminar"
                  className="grid h-8 w-8 place-items-center rounded-full text-muted transition hover:bg-terracotta/10 hover:text-terracotta active:scale-90"
                >
                  <Trash2 size={15} strokeWidth={2} />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
