import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { updateProfile, useProfile } from '@/features/profile/api'
import {
  ACTIVITY_OPTIONS,
  GOAL_OPTIONS,
  PACE_OPTIONS,
  SEX_OPTIONS,
} from '@/features/profile/options'
import type { ProfileDraft } from '@/features/profile/types'
import { parseAuthError } from '@/features/auth/authError'
import {
  ContinueButton,
  NumberField,
  OptionCard,
  StepFrame,
} from './OnboardingUI'

type StepKey =
  | 'goal'
  | 'sex'
  | 'birth_date'
  | 'height'
  | 'current_weight'
  | 'target_weight'
  | 'pace'
  | 'activity'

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

export function OnboardingPage() {
  const { data: profile, isLoading } = useProfile()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [draft, setDraft] = useState<ProfileDraft>({})
  const [index, setIndex] = useState(0)

  const steps = useMemo<StepKey[]>(() => {
    const base: StepKey[] = ['goal', 'sex', 'birth_date', 'height', 'current_weight']
    if (draft.goal === 'lose') base.push('target_weight', 'pace')
    base.push('activity')
    return base
  }, [draft.goal])

  const mutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: (data) => {
      queryClient.setQueryData(['profile'], data)
      navigate('/', { replace: true })
    },
  })

  if (isLoading) return <FullScreenLoader />
  if (profile?.is_complete) return <Navigate to="/" replace />

  const key = steps[index]
  const set = (patch: ProfileDraft) => setDraft((d) => ({ ...d, ...patch }))

  const canContinue = (): boolean => {
    switch (key) {
      case 'goal':
        return !!draft.goal
      case 'sex':
        return !!draft.sex
      case 'birth_date': {
        const age = draft.birth_date ? ageFrom(draft.birth_date) : null
        return age !== null && age >= 13 && age <= 100
      }
      case 'height':
        return !!draft.height_cm && draft.height_cm >= 100 && draft.height_cm <= 250
      case 'current_weight':
        return isWeight(draft.current_weight_kg)
      case 'target_weight':
        return isWeight(draft.target_weight_kg)
      case 'pace':
        return !!draft.weekly_pace_kg
      case 'activity':
        return !!draft.activity_level
    }
  }

  const isLast = index === steps.length - 1

  const goNext = () => {
    if (!canContinue()) return
    if (isLast) return submit()
    setIndex((i) => i + 1)
  }
  const goBack = index > 0 ? () => setIndex((i) => i - 1) : undefined

  const submit = () => mutation.mutate(buildPayload(draft))

  // Selección que avanza sola (pasos de opción única).
  const pick = (patch: ProfileDraft) => {
    if (isLast) {
      mutation.mutate(buildPayload({ ...draft, ...patch }))
    } else {
      set(patch)
      setIndex((i) => i + 1)
    }
  }

  const commonProps = {
    step: index,
    total: steps.length,
    onBack: goBack,
  }

  return (
    <>
      {key === 'goal' && (
        <StepFrame
          {...commonProps}
          title="¿Qué te trae a Saludable?"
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
                selected={draft.goal === o.value}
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
                selected={draft.sex === o.value}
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
          footer={<ContinueButton disabled={!canContinue()} onClick={goNext} />}
        >
          <input
            type="date"
            max={new Date().toISOString().slice(0, 10)}
            min="1920-01-01"
            value={draft.birth_date ?? ''}
            onChange={(e) => set({ birth_date: e.target.value })}
            className="w-full rounded-2xl border border-line bg-surface px-4 py-4 text-center text-lg text-ink shadow-soft outline-none transition duration-200 ease-out-expo focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
        </StepFrame>
      )}

      {key === 'height' && (
        <StepFrame
          {...commonProps}
          title="¿Cuánto mides?"
          footer={<ContinueButton disabled={!canContinue()} onClick={goNext} />}
        >
          <NumberField
            autoFocus
            unit="cm"
            min={100}
            max={250}
            placeholder="170"
            value={draft.height_cm?.toString() ?? ''}
            onChange={(v) => set({ height_cm: v ? Number(v) : undefined })}
          />
        </StepFrame>
      )}

      {key === 'current_weight' && (
        <StepFrame
          {...commonProps}
          title="¿Cuál es tu peso actual?"
          footer={<ContinueButton disabled={!canContinue()} onClick={goNext} />}
        >
          <NumberField
            autoFocus
            unit="kg"
            min={30}
            max={400}
            placeholder="70"
            value={draft.current_weight_kg ?? ''}
            onChange={(v) => set({ current_weight_kg: v || undefined })}
          />
        </StepFrame>
      )}

      {key === 'target_weight' && (
        <StepFrame
          {...commonProps}
          title="¿Cuál es tu peso objetivo?"
          help="La meta hacia la que trabajaremos, sin prisa y de forma saludable."
          footer={<ContinueButton disabled={!canContinue()} onClick={goNext} />}
        >
          <NumberField
            autoFocus
            unit="kg"
            min={30}
            max={400}
            placeholder="65"
            value={draft.target_weight_kg ?? ''}
            onChange={(v) => set({ target_weight_kg: v || undefined })}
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
                selected={draft.weekly_pace_kg === o.value}
                onClick={() => pick({ weekly_pace_kg: o.value })}
              />
            ))}
          </div>
        </StepFrame>
      )}

      {key === 'activity' && (
        <StepFrame
          {...commonProps}
          title="¿Qué tan activo eres?"
          help="Incluye tu día a día, no solo el ejercicio planeado."
          footer={
            mutation.isError ? (
              <p
                className="rounded-xl bg-terracotta/10 px-3 py-2 text-sm font-medium text-terracotta"
                role="alert"
              >
                {parseAuthError(mutation.error)}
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
                selected={draft.activity_level === o.value}
                onClick={() => pick({ activity_level: o.value })}
              />
            ))}
          </div>
        </StepFrame>
      )}
    </>
  )
}

function buildPayload(d: ProfileDraft): ProfileDraft {
  const payload: ProfileDraft = {
    goal: d.goal,
    sex: d.sex,
    birth_date: d.birth_date,
    height_cm: d.height_cm,
    current_weight_kg: d.current_weight_kg,
    activity_level: d.activity_level,
  }
  if (d.goal === 'lose') {
    payload.target_weight_kg = d.target_weight_kg
    payload.weekly_pace_kg = d.weekly_pace_kg
  }
  return payload
}

function isWeight(v?: string): boolean {
  if (!v) return false
  const n = Number(v)
  return n >= 30 && n <= 400
}

function FullScreenLoader() {
  return (
    <div className="grid min-h-full place-items-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-brand" />
    </div>
  )
}
