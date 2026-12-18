import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { parseAuthError } from '@/features/auth/authError'
import { updateProfile, useProfile } from '@/features/profile/api'
import {
  ACTIVITY_OPTIONS,
  DIET_OPTIONS,
  GOAL_OPTIONS,
  MEALS_OPTIONS,
  PACE_OPTIONS,
  SEX_OPTIONS,
  SLEEP_OPTIONS,
  SLEEP_TRACKER_OPTIONS,
} from '@/features/profile/options'
import type {
  ActivityLevel,
  Diet,
  Goal,
  ProfileDraft,
  Sex,
  WeightUnit,
} from '@/features/profile/types'
import { LIMITS } from '@/lib/limits'
import { fromKg, toKg, weightRange } from '@/lib/units'
import {
  ContinueButton,
  NumberField,
  OptionCard,
  SkipButton,
  StepFrame,
  UnitToggle,
} from './OnboardingUI'

interface OnbState {
  goal?: Goal
  sex?: Sex
  birth_date?: string
  height_cm?: number
  activity_level?: ActivityLevel
  weight_unit: WeightUnit
  current_weight?: string // en weight_unit
  target_weight?: string // en weight_unit
  weekly_pace_kg?: string
  water_l?: string // litros (display)
  diet?: Diet
  meals_per_day?: string
  sleep_goal_hours?: string
  has_sleep_tracker?: boolean
}

type StepKey =
  | 'goal'
  | 'sex'
  | 'birth_date'
  | 'height'
  | 'current_weight'
  | 'target_weight'
  | 'pace'
  | 'activity'
  | 'water'
  | 'diet'
  | 'meals'
  | 'sleep'
  | 'sleep_tracker'

function underage(birthDate?: string): boolean {
  const age = birthDate ? ageFrom(birthDate) : null
  return age !== null && age >= 0 && age < LIMITS.ageYears.min
}

function ageFrom(birthDate: string): number | null {
  if (!birthDate) return null
  const b = new Date(birthDate)
  if (Number.isNaN(b.getTime())) return null
  const today = new Date()
  let age = today.getFullYear() - b.getFullYear()
  const m = today.getMonth() - b.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age--
  return age
}

const round1 = (n: number) => (Math.round(n * 10) / 10).toString()

function suggestedWaterMl(kg: number): number {
  return Math.round((kg * 35) / 50) * 50
}

function corePayload(s: OnbState): ProfileDraft {
  const unit = s.weight_unit
  const payload: ProfileDraft = {
    goal: s.goal,
    sex: s.sex,
    birth_date: s.birth_date,
    height_cm: s.height_cm,
    activity_level: s.activity_level,
    weight_unit: unit,
    current_weight_kg: toKg(Number(s.current_weight), unit).toFixed(1),
  }
  if (s.goal === 'lose') {
    payload.target_weight_kg = toKg(Number(s.target_weight), unit).toFixed(1)
    payload.weekly_pace_kg = s.weekly_pace_kg
  }
  return payload
}

export function OnboardingPage() {
  const { data: profile, isLoading } = useProfile()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [state, setState] = useState<OnbState>({ weight_unit: 'kg' })
  const [index, setIndex] = useState(0)
  // Al guardar el núcleo el perfil pasa a completo; esta bandera evita que el
  // guard nos saque al dashboard antes de mostrar los pasos extra.
  const [coreCommitted, setCoreCommitted] = useState(false)

  const steps = useMemo<StepKey[]>(() => {
    const s: StepKey[] = ['goal', 'sex', 'birth_date', 'height', 'current_weight']
    if (state.goal === 'lose') s.push('target_weight', 'pace')
    s.push('activity', 'water', 'diet', 'meals', 'sleep', 'sleep_tracker')
    return s
  }, [state.goal])

  // Guarda el núcleo (datos del cálculo) al terminar "actividad": a partir de
  // aquí el perfil ya está completo aunque abandonen los pasos extra.
  const saveCore = useMutation({
    mutationFn: updateProfile,
    onSuccess: (data) => {
      setCoreCommitted(true)
      queryClient.setQueryData(['profile'], data)
      setIndex((i) => i + 1)
    },
  })

  // Guarda incremental de un campo extra (no crítico); silencioso si falla.
  const patchField = (patch: ProfileDraft) =>
    updateProfile(patch)
      .then((data) => queryClient.setQueryData(['profile'], data))
      .catch(() => {})

  if (isLoading) return <FullScreenLoader />
  // Solo redirige si el perfil ya venía completo (usuario que regresa), no
  // cuando acabamos de guardar el núcleo y seguimos en los pasos extra.
  if (profile?.is_complete && !coreCommitted) return <Navigate to="/" replace />

  const key = steps[index]
  const set = (patch: Partial<OnbState>) => setState((s) => ({ ...s, ...patch }))
  const advance = () => setIndex((i) => i + 1)
  const goBack = index > 0 ? () => setIndex((i) => i - 1) : undefined
  const goDashboard = () => navigate('/', { replace: true })

  const changeUnit = (u: WeightUnit) =>
    setState((s) => {
      const conv = (val?: string) =>
        val ? round1(fromKg(toKg(Number(val), s.weight_unit), u)) : val
      return {
        ...s,
        weight_unit: u,
        current_weight: conv(s.current_weight),
        target_weight: conv(s.target_weight),
      }
    })

  const range = weightRange(state.weight_unit)
  const currentKg = state.current_weight
    ? toKg(Number(state.current_weight), state.weight_unit)
    : 0
  const suggestedL = (suggestedWaterMl(currentKg || 70) / 1000).toFixed(1)
  const waterValue = state.water_l ?? suggestedL

  const commonProps = { step: index, total: steps.length, onBack: goBack }

  // Selección que avanza sola (pasos de opción única no críticos).
  const pick = (patch: Partial<OnbState>) => {
    set(patch)
    advance()
  }

  return (
    <>
      {key === 'goal' && (
        <StepFrame
          {...commonProps}
          title="¿Qué te trae a Latido?"
          help="Tu razón de uso personaliza objetivos, métricas y el tono de la app. Puedes cambiarla después."
        >
          <div className="space-y-3">
            {GOAL_OPTIONS.map((o, i) => (
              <OptionCard
                key={o.value}
                index={i}
                label={o.label}
                description={o.description}
                icon={o.icon}
                selected={state.goal === o.value}
                onClick={() => pick({ goal: o.value })}
              />
            ))}
          </div>
        </StepFrame>
      )}

      {key === 'sex' && (
        <StepFrame
          {...commonProps}
          title="¿Cuál es tu sexo biológico?"
          help="Lo usamos solo para calcular tu metabolismo basal (fórmula de Mifflin-St Jeor). Es un dato clínico, no una etiqueta de identidad."
        >
          <div className="space-y-3">
            {SEX_OPTIONS.map((o, i) => (
              <OptionCard
                key={o.value}
                index={i}
                label={o.label}
                icon={o.icon}
                selected={state.sex === o.value}
                onClick={() => pick({ sex: o.value })}
              />
            ))}
          </div>
        </StepFrame>
      )}

      {key === 'birth_date' && (
        <StepFrame
          {...commonProps}
          title="¿Cuándo naciste?"
          help="La edad ajusta el cálculo de tu gasto energético."
          footer={<ContinueButton disabled={!canContinue(key, state, range)} onClick={advance} />}
        >
          <input
            type="date"
            aria-label="Fecha de nacimiento"
            aria-describedby="edad-minima"
            max={new Date().toISOString().slice(0, 10)}
            min="1920-01-01"
            value={state.birth_date ?? ''}
            onChange={(e) => set({ birth_date: e.target.value })}
            className="w-full rounded-2xl border border-line bg-surface px-4 py-4 text-center text-lg text-ink shadow-soft outline-none transition duration-200 ease-out-expo focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
          <p id="edad-minima" role="status" className="mt-3 text-center text-sm text-muted">
            {underage(state.birth_date)
              ? `Latido es para personas de ${LIMITS.ageYears.min} años o más.`
              : ''}
          </p>
        </StepFrame>
      )}

      {key === 'height' && (
        <StepFrame
          {...commonProps}
          title="¿Cuánto mides?"
          footer={<ContinueButton disabled={!canContinue(key, state, range)} onClick={advance} />}
        >
          <NumberField
            autoFocus
            unit="cm"
            min={100}
            max={250}
            placeholder="170"
            value={state.height_cm?.toString() ?? ''}
            onChange={(v) => set({ height_cm: v ? Number(v) : undefined })}
          />
        </StepFrame>
      )}

      {key === 'current_weight' && (
        <StepFrame
          {...commonProps}
          title="¿Cuál es tu peso actual?"
          footer={<ContinueButton disabled={!canContinue(key, state, range)} onClick={advance} />}
        >
          <UnitToggle unit={state.weight_unit} onChange={changeUnit} />
          <NumberField
            autoFocus
            unit={state.weight_unit}
            min={range.min}
            max={range.max}
            placeholder={state.weight_unit === 'kg' ? '70' : '154'}
            value={state.current_weight ?? ''}
            onChange={(v) => set({ current_weight: v || undefined })}
          />
        </StepFrame>
      )}

      {key === 'target_weight' && (
        <StepFrame
          {...commonProps}
          title="¿Cuál es tu peso objetivo?"
          help="La meta hacia la que trabajaremos, sin prisa y de forma saludable."
          footer={<ContinueButton disabled={!canContinue(key, state, range)} onClick={advance} />}
        >
          <UnitToggle unit={state.weight_unit} onChange={changeUnit} />
          <NumberField
            autoFocus
            unit={state.weight_unit}
            min={range.min}
            max={range.max}
            placeholder={state.weight_unit === 'kg' ? '65' : '143'}
            value={state.target_weight ?? ''}
            onChange={(v) => set({ target_weight: v || undefined })}
          />
        </StepFrame>
      )}

      {key === 'pace' && (
        <StepFrame
          {...commonProps}
          title="¿A qué ritmo quieres avanzar?"
          help="Un ritmo moderado es más fácil de sostener y cuida tu masa muscular."
        >
          <div className="space-y-3">
            {PACE_OPTIONS.map((o, i) => (
              <OptionCard
                key={o.value}
                index={i}
                label={o.label}
                description={o.description}
                icon={o.icon}
                selected={state.weekly_pace_kg === o.value}
                onClick={() => pick({ weekly_pace_kg: o.value })}
              />
            ))}
          </div>
        </StepFrame>
      )}

      {key === 'activity' && (
        <StepFrame
          {...commonProps}
          title="¿Cómo es tu día sin contar el ejercicio?"
          help="El ejercicio lo registras aparte y suma a tu objetivo del día."
          footer={
            saveCore.isError ? (
              <p
                className="rounded-xl bg-terracotta/10 px-3 py-2 text-sm font-medium text-terracotta"
                role="alert"
              >
                {parseAuthError(saveCore.error)}
              </p>
            ) : undefined
          }
        >
          <div className="space-y-3">
            {ACTIVITY_OPTIONS.map((o, i) => (
              <OptionCard
                key={o.value}
                index={i}
                label={o.label}
                description={o.description}
                icon={o.icon}
                selected={state.activity_level === o.value}
                onClick={() => {
                  const next = { ...state, activity_level: o.value }
                  setState(next)
                  saveCore.mutate(corePayload(next))
                }}
              />
            ))}
          </div>
        </StepFrame>
      )}

      {key === 'water' && (
        <StepFrame
          {...commonProps}
          title="¿Cuál es tu meta de agua?"
          help="La calculamos desde tu peso. Ajústala si quieres; podrás registrar tu consumo en el inicio."
          footer={
            <>
              <ContinueButton
                onClick={() => {
                  patchField({ water_goal_ml: Math.round(Number(waterValue) * 1000) })
                  advance()
                }}
              />
              <SkipButton onClick={advance} />
            </>
          }
        >
          <NumberField
            autoFocus
            unit="L"
            min={0.5}
            max={8}
            step={0.1}
            value={waterValue}
            onChange={(v) => set({ water_l: v || undefined })}
          />
        </StepFrame>
      )}

      {key === 'diet' && (
        <StepFrame
          {...commonProps}
          title="¿Cómo comes?"
          help="Nos ayuda a personalizar recomendaciones de comida latina."
          footer={<SkipButton onClick={advance} />}
        >
          <div className="space-y-3">
            {DIET_OPTIONS.map((o, i) => (
              <OptionCard
                key={o.value}
                index={i}
                label={o.label}
                description={o.description}
                icon={o.icon}
                selected={state.diet === o.value}
                onClick={() => {
                  patchField({ diet: o.value })
                  pick({ diet: o.value })
                }}
              />
            ))}
          </div>
        </StepFrame>
      )}

      {key === 'meals' && (
        <StepFrame
          {...commonProps}
          title="¿Cuántas comidas haces al día?"
          footer={<SkipButton onClick={advance} />}
        >
          <div className="space-y-3">
            {MEALS_OPTIONS.map((o, i) => (
              <OptionCard
                key={o.value}
                index={i}
                label={o.label}
                description={o.description}
                icon={o.icon}
                selected={state.meals_per_day === o.value}
                onClick={() => {
                  patchField({ meals_per_day: Number(o.value) })
                  pick({ meals_per_day: o.value })
                }}
              />
            ))}
          </div>
        </StepFrame>
      )}

      {key === 'sleep' && (
        <StepFrame
          {...commonProps}
          title="¿Cuánto quieres dormir?"
          help="El descanso también es parte de tu salud."
          footer={<SkipButton onClick={advance} />}
        >
          <div className="space-y-3">
            {SLEEP_OPTIONS.map((o, i) => (
              <OptionCard
                key={o.value}
                index={i}
                label={o.label}
                description={o.description}
                icon={o.icon}
                selected={state.sleep_goal_hours === o.value}
                onClick={() => {
                  patchField({ sleep_goal_hours: o.value })
                  pick({ sleep_goal_hours: o.value })
                }}
              />
            ))}
          </div>
        </StepFrame>
      )}

      {key === 'sleep_tracker' && (
        <StepFrame
          {...commonProps}
          title="¿Usas un reloj o pulsera?"
          help="Si mides tu sueño con un wearable, más adelante podremos integrarlo."
          footer={<SkipButton onClick={goDashboard}>Terminar</SkipButton>}
        >
          <div className="space-y-3">
            {SLEEP_TRACKER_OPTIONS.map((o, i) => (
              <OptionCard
                key={String(o.value)}
                index={i}
                label={o.label}
                description={o.description}
                icon={o.icon}
                selected={state.has_sleep_tracker === o.value}
                onClick={() => {
                  patchField({ has_sleep_tracker: o.value })
                  goDashboard()
                }}
              />
            ))}
          </div>
        </StepFrame>
      )}
    </>
  )
}

function canContinue(key: StepKey, s: OnbState, range: { min: number; max: number }): boolean {
  switch (key) {
    case 'birth_date': {
      const age = s.birth_date ? ageFrom(s.birth_date) : null
      return age !== null && age >= LIMITS.ageYears.min && age <= LIMITS.ageYears.max
    }
    case 'height':
      return !!s.height_cm && s.height_cm >= 100 && s.height_cm <= 250
    case 'current_weight':
      return inWeightRange(s.current_weight, range)
    case 'target_weight':
      return inWeightRange(s.target_weight, range)
    default:
      return true
  }
}

function inWeightRange(v: string | undefined, range: { min: number; max: number }): boolean {
  if (!v) return false
  const n = Number(v)
  return n >= range.min && n <= range.max
}

function FullScreenLoader() {
  return (
    <div className="grid min-h-full place-items-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-brand" />
    </div>
  )
}
