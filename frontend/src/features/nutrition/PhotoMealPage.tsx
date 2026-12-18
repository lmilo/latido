import { useMutation } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { ArrowLeft, Camera, Check, Loader2, RotateCcw, Search, ShieldCheck } from 'lucide-react'
import { type ChangeEvent, useEffect, useId, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { setAiPhotoConsent } from '@/features/auth/api'
import { parseAuthError } from '@/features/auth/authError'
import { queryClient } from '@/lib/queryClient'
import { formatKcal } from '@/lib/format'
import { shrinkPhoto } from '@/lib/image'
import { LIMITS } from '@/lib/limits'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { useAuthStore } from '@/stores/auth'
import { createMeal, todayLocal, useFoodSearch } from './api'
import { defaultMealType, MEAL_TYPES } from './mealTypes'
import { analyzePhoto, kcalOf, type PhotoSuggestion } from './photoApi'
import type { Food, MealType } from './types'

interface Draft {
  key: number
  name: string
  include: boolean
  food: Food | null
  options: Food[]
  grams: string
  low: number
  high: number
}

const toDraft = (s: PhotoSuggestion, key: number): Draft => ({
  key,
  name: s.name,
  include: s.candidates.length > 0,
  food: s.candidates[0] ?? null,
  options: s.candidates,
  grams: String(s.grams),
  low: s.grams_low,
  high: s.grams_high,
})

const validGrams = (g: string) => {
  const n = Number(g)
  return Number.isFinite(n) && n >= LIMITS.mealGrams.min && n <= LIMITS.mealGrams.max
}

export function PhotoMealPage() {
  const navigate = useNavigate()
  const consented = useAuthStore((s) => s.user?.ai_photo_consent === true)

  return (
    <div className="mx-auto max-w-xl px-4 pb-32 pt-5">
      <header className="mb-5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate('/registrar')}
          aria-label="Volver"
          className="grid h-10 w-10 place-items-center rounded-full text-muted transition duration-200 ease-out-expo hover:bg-surface-2 hover:text-ink active:scale-[0.92]"
        >
          <ArrowLeft size={20} strokeWidth={2.25} />
        </button>
        <h1 className="display text-2xl font-semibold text-ink">Registrar con foto</h1>
      </header>
      <main>{consented ? <PhotoFlow /> : <PhotoConsent />}</main>
    </div>
  )
}

function PhotoConsent() {
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const [checked, setChecked] = useState(false)
  const mutation = useMutation({ mutationFn: () => setAiPhotoConsent(true), onSuccess: setUser })

  return (
    <section aria-labelledby="ia-titulo" className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
      <h2 id="ia-titulo" className="flex items-center gap-2 text-base font-semibold text-ink">
        <ShieldCheck size={18} strokeWidth={2.25} className="text-brand-strong" />
        Antes de tu primera foto
      </h2>
      <div className="mt-3 space-y-2 text-sm leading-relaxed text-ink">
        <p>
          Para leer la foto la enviamos a <strong>Gemini, de Google</strong>. Solo va la imagen, sin tu
          nombre ni tu correo, y Latido no la guarda.
        </p>
        <p>
          Usamos la versión gratuita: <strong>Google puede usar esas fotos para mejorar sus productos, y
          personas de Google pueden verlas.</strong> Toma la foto solo del plato, sin personas ni documentos.
        </p>
        <p className="text-muted">
          Es opcional: puedes registrar a mano siempre, y revocar este permiso en Ajustes.
        </p>
      </div>
      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface-2/40 p-3 text-sm text-ink">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-brand-strong"
        />
        <span>
          Autorizo enviar mis fotos de comida a Google para estimar porciones, según la{' '}
          <Link to="/privacidad" className="font-semibold text-brand-strong underline underline-offset-2">
            política de privacidad
          </Link>
          .
        </span>
      </label>
      {mutation.isError && (
        <p className="mt-3 rounded-xl bg-terracotta/10 px-3 py-2 text-sm font-medium text-ink" role="alert">
          {parseAuthError(mutation.error)}
        </p>
      )}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          disabled={!checked || mutation.isPending || !user}
          onClick={() => mutation.mutate()}
          className="flex-1 rounded-xl bg-brand-strong px-4 py-3 text-sm font-semibold text-on-brand shadow-soft transition hover:brightness-110 disabled:opacity-50"
        >
          {mutation.isPending ? 'Guardando…' : 'Autorizo y sigo'}
        </button>
        <Link
          to="/registrar"
          className="flex-1 rounded-xl border border-line px-4 py-3 text-center text-sm font-semibold text-ink transition hover:bg-surface-2"
        >
          Registrar a mano
        </Link>
      </div>
    </section>
  )
}

function PhotoFlow() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const inputId = useId()
  const [preview, setPreview] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Draft[] | null>(null)
  const [mealType, setMealType] = useState<MealType>(defaultMealType)

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])

  const read = useMutation({
    mutationFn: async (file: File) => {
      const small = await shrinkPhoto(file)
      setPreview(URL.createObjectURL(small))
      return analyzePhoto(small)
    },
    onSuccess: (r) => setDrafts(r.items.map(toDraft)),
    onError: (error) => {
      const code = error instanceof AxiosError ? (error.response?.data as { code?: string })?.code : undefined
      if (code === 'ai_photo_consent_required' && user) setUser({ ...user, ai_photo_consent: false })
    },
  })

  const chosen = (drafts ?? []).filter((d) => d.include && d.food && validGrams(d.grams))
  const save = useMutation({
    mutationFn: async () => {
      const date = todayLocal()
      // En serie: si una falla, las anteriores ya quedaron y se puede reintentar el resto.
      for (const d of chosen) {
        await createMeal({ date, meal_type: mealType, food_id: d.food!.id, quantity_g: d.grams })
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['meals'] })
      navigate('/')
    },
  })

  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setDrafts(null)
    read.mutate(file)
  }

  const update = (key: number, patch: Partial<Draft>) =>
    setDrafts((ds) => ds?.map((d) => (d.key === key ? { ...d, ...patch } : d)) ?? null)

  const total = chosen.reduce((sum, d) => sum + kcalOf(d.food!, Number(d.grams)), 0)
  const totalLow = chosen.reduce((sum, d) => sum + kcalOf(d.food!, d.low), 0)
  const totalHigh = chosen.reduce((sum, d) => sum + kcalOf(d.food!, d.high), 0)

  return (
    <>
      <input id={inputId} type="file" accept="image/*" className="sr-only" onChange={onFile} />

      {!preview && !read.isPending && (
        <label
          htmlFor={inputId}
          className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-line bg-surface px-6 py-12 text-center transition hover:border-brand/50 focus-within:border-brand"
        >
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
            <Camera size={26} strokeWidth={2} />
          </span>
          <span className="text-base font-semibold text-ink">Toma o elige una foto de tu plato</span>
          <span className="max-w-xs text-sm text-muted">
            De frente o desde arriba, con buena luz. Latido sugiere y tú confirmas antes de guardar.
          </span>
        </label>
      )}

      {preview && (
        <img
          src={preview}
          alt="Tu foto, solo en este dispositivo"
          className="mb-4 max-h-64 w-full rounded-2xl object-cover shadow-soft"
        />
      )}

      {read.isPending && (
        <p role="status" className="flex items-center justify-center gap-2 py-6 text-sm text-muted">
          <Loader2 size={18} className="animate-spin text-brand" /> Leyendo tu plato…
        </p>
      )}

      {read.isError && (
        <div role="alert" className="rounded-xl bg-terracotta/10 px-4 py-3 text-sm text-ink">
          <p className="font-medium">{parseAuthError(read.error)}</p>
          <div className="mt-2 flex gap-4">
            <label htmlFor={inputId} className="cursor-pointer font-semibold text-brand-strong underline underline-offset-2">
              Probar otra foto
            </label>
            <Link to="/registrar" className="font-semibold text-brand-strong underline underline-offset-2">
              Registrar a mano
            </Link>
          </div>
        </div>
      )}

      {drafts && drafts.length === 0 && (
        <div role="status" className="rounded-xl border border-line bg-surface px-4 py-4 text-sm text-ink">
          No reconocimos comida en esta foto.{' '}
          <label htmlFor={inputId} className="cursor-pointer font-semibold text-brand-strong underline underline-offset-2">
            Prueba con otra
          </label>{' '}
          o{' '}
          <Link to="/registrar" className="font-semibold text-brand-strong underline underline-offset-2">
            regístrala a mano
          </Link>
          .
        </div>
      )}

      {drafts && drafts.length > 0 && (
        <section aria-labelledby="revisa-titulo">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="revisa-titulo" className="text-base font-semibold text-ink">
              Revisa lo que vimos
            </h2>
            <label
              htmlFor={inputId}
              className="inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-brand-strong"
            >
              <RotateCcw size={14} strokeWidth={2.25} /> Otra foto
            </label>
          </div>
          <p className="mt-1 text-sm text-muted">
            Las porciones son una estimación. Corrige los gramos si sabes cuánto era.
          </p>

          <fieldset className="mt-4">
            <legend className="mb-2 text-sm font-medium text-ink">¿Qué comida es?</legend>
            <div className="flex flex-wrap gap-2">
              {MEAL_TYPES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  aria-pressed={mealType === m.value}
                  onClick={() => setMealType(m.value)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                    mealType === m.value
                      ? 'border-brand-strong bg-brand-strong text-on-brand'
                      : 'border-line bg-surface text-ink hover:border-brand/40'
                  }`}
                >
                  <m.icon size={14} strokeWidth={2.25} /> {m.label}
                </button>
              ))}
            </div>
          </fieldset>

          <ul className="mt-4 space-y-3">
            {drafts.map((d) => (
              <SuggestionRow key={d.key} draft={d} onChange={(patch) => update(d.key, patch)} />
            ))}
          </ul>
        </section>
      )}

      {drafts && drafts.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 px-4 pb-5 pt-3 backdrop-blur">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="display text-xl font-semibold tabular-nums text-ink">≈ {formatKcal(total)} kcal</p>
              <p className="text-xs text-muted">
                {chosen.length > 0
                  ? `entre ${formatKcal(totalLow)} y ${formatKcal(totalHigh)} según la porción`
                  : 'Elige al menos un alimento'}
              </p>
            </div>
            <button
              type="button"
              disabled={chosen.length === 0 || save.isPending}
              onClick={() => save.mutate()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-strong px-4 py-3 text-sm font-semibold text-on-brand shadow-soft transition hover:brightness-110 disabled:opacity-50"
            >
              <Check size={16} strokeWidth={2.5} />
              {save.isPending ? 'Guardando…' : `Guardar ${chosen.length} ${chosen.length === 1 ? 'alimento' : 'alimentos'}`}
            </button>
          </div>
          {save.isError && (
            <p role="alert" className="mx-auto mt-2 max-w-xl text-sm font-medium text-ink">
              {parseAuthError(save.error)}
            </p>
          )}
        </div>
      )}
    </>
  )
}

function SuggestionRow({ draft, onChange }: { draft: Draft; onChange: (p: Partial<Draft>) => void }) {
  const [picking, setPicking] = useState(draft.options.length === 0)
  const gramsId = useId()
  const kcal = draft.food && validGrams(draft.grams) ? kcalOf(draft.food, Number(draft.grams)) : null

  return (
    <li
      className={`rounded-2xl border p-4 transition ${
        draft.include ? 'border-line bg-surface shadow-soft' : 'border-dashed border-line bg-surface-2/40'
      }`}
    >
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={draft.include}
          disabled={!draft.food}
          onChange={(e) => onChange({ include: e.target.checked })}
          aria-label={`Incluir ${draft.name}`}
          className="mt-1 h-5 w-5 shrink-0 accent-brand-strong"
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted">Vimos: {draft.name}</p>
          {draft.food ? (
            <p className="font-medium text-ink">{draft.food.name}</p>
          ) : (
            <p className="text-sm font-medium text-ink">No está en la base. Búscalo:</p>
          )}

          {draft.options.length > 1 && !picking && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {draft.options.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={draft.food?.id === f.id}
                  onClick={() => onChange({ food: f, include: true })}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                    draft.food?.id === f.id ? 'border-brand-strong bg-brand-soft text-brand-strong' : 'border-line text-muted'
                  }`}
                >
                  {f.name}
                </button>
              ))}
            </div>
          )}

          {picking ? (
            <FoodPicker
              initial={draft.name}
              onPick={(f) => {
                onChange({ food: f, include: true })
                setPicking(false)
              }}
            />
          ) : (
            <button
              type="button"
              onClick={() => setPicking(true)}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-strong"
            >
              <Search size={12} strokeWidth={2.5} /> Buscar otro
            </button>
          )}

          {draft.food && (
            <div className="mt-3 flex items-end gap-3">
              <label htmlFor={gramsId} className="block">
                <span className="mb-1 block text-xs font-medium text-ink">Gramos</span>
                <input
                  id={gramsId}
                  type="number"
                  inputMode="decimal"
                  min={LIMITS.mealGrams.min}
                  max={LIMITS.mealGrams.max}
                  value={draft.grams}
                  onChange={(e) => onChange({ grams: e.target.value })}
                  aria-invalid={!validGrams(draft.grams)}
                  className="w-24 rounded-xl border border-line bg-surface-2/60 px-3 py-2 tabular-nums text-ink outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 aria-[invalid=true]:border-terracotta"
                />
              </label>
              <p className="pb-2 text-sm text-muted">
                {kcal !== null ? (
                  <>
                    <span className="font-semibold tabular-nums text-ink">{formatKcal(kcal)} kcal</span> · estimado{' '}
                    <span className="whitespace-nowrap">
                      {draft.low}–{draft.high} g
                    </span>
                  </>
                ) : (
                  `Entre ${LIMITS.mealGrams.min} y ${formatKcal(LIMITS.mealGrams.max)} g`
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </li>
  )
}

function FoodPicker({ initial, onPick }: { initial: string; onPick: (f: Food) => void }) {
  const [q, setQ] = useState(initial)
  const debounced = useDebouncedValue(q, 350)
  const { foods, isLoading, isFetchingOff } = useFoodSearch(debounced)

  return (
    <div className="mt-2">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Buscar alimento"
        className="w-full rounded-xl border border-line bg-surface-2/60 px-3 py-2 text-sm text-ink outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
      />
      <ul className="mt-1.5 max-h-48 overflow-auto">
        {foods.slice(0, 6).map((f) => (
          <li key={f.id}>
            <button
              type="button"
              onClick={() => onPick(f)}
              className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-surface-2"
            >
              <span className="truncate text-ink">{f.name}</span>
              <span className="shrink-0 text-xs tabular-nums text-muted">
                {Math.round(Number(f.energy_kcal_100g))} kcal/100 g
              </span>
            </button>
          </li>
        ))}
      </ul>
      {(isLoading || isFetchingOff) && <p className="px-2 py-1 text-xs text-muted">Buscando…</p>}
      {!isLoading && !isFetchingOff && debounced.trim().length >= 2 && foods.length === 0 && (
        <p className="px-2 py-1 text-xs text-muted">Sin resultados. Prueba con otro nombre.</p>
      )}
    </div>
  )
}

