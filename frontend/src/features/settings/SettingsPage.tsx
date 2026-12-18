import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Check,
  Download,
  Dumbbell,
  LogOut,
  Ruler,
  ShieldCheck,
  Target,
  Trash2,
  User as UserIcon,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ThemeToggle } from '@/components/ThemeToggle'
import { downloadMyData, signOut } from '@/features/auth/api'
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
} from '@/features/profile/options'
import type { Profile, ProfileDraft, WeightUnit } from '@/features/profile/types'
import { fromKg, toKg, weightRange } from '@/lib/units'
import { useAuthStore } from '@/stores/auth'
import { AiPhotoRow } from './AiPhotoRow'
import { DeleteAccountDialog } from './DeleteAccountDialog'
import { AccountAction, DateInput, NumberInput, Row, Section, Segmented, Select } from './SettingsUI'

const round1 = (n: number) => Math.round(n * 10) / 10
const asSelect = (opts: { value: string; label: string }[]) =>
  opts.map((o) => ({ value: o.value, label: o.label }))

interface FormState {
  goal: string
  sex: string
  birth_date: string
  height_cm: string
  activity_level: string
  weight_unit: WeightUnit
  current_weight: string
  target_weight: string
  weekly_pace_kg: string
  water_l: string
  diet: string
  meals_per_day: string
  sleep_goal_hours: string
  has_sleep_tracker: string // '' | 'yes' | 'no'
  exercise_credit_pct: '0' | '50' | '100'
}

function initForm(p: Profile): FormState {
  const unit = p.weight_unit
  const w = (kg: string | null) => (kg ? String(round1(fromKg(Number(kg), unit))) : '')
  return {
    goal: p.goal || '',
    sex: p.sex || '',
    birth_date: p.birth_date ?? '',
    height_cm: p.height_cm ? String(p.height_cm) : '',
    activity_level: p.activity_level || '',
    weight_unit: unit,
    current_weight: w(p.current_weight_kg),
    target_weight: w(p.target_weight_kg),
    weekly_pace_kg: p.weekly_pace_kg ? String(Number(p.weekly_pace_kg)) : '0.5',
    water_l: p.water_goal_ml ? String(p.water_goal_ml / 1000) : '',
    diet: p.diet || '',
    exercise_credit_pct: String(p.exercise_credit_pct ?? 50) as FormState['exercise_credit_pct'],
    meals_per_day: p.meals_per_day ? String(p.meals_per_day) : '',
    sleep_goal_hours: p.sleep_goal_hours ? String(Number(p.sleep_goal_hours)) : '',
    has_sleep_tracker:
      p.has_sleep_tracker === true ? 'yes' : p.has_sleep_tracker === false ? 'no' : '',
  }
}

export function SettingsPage() {
  const { data: profile, isLoading } = useProfile()
  if (isLoading || !profile) return <Loader />
  return <SettingsForm key={profile.updated_at ?? 'p'} profile={profile} />
}

function SettingsForm({ profile }: { profile: Profile }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const [deleting, setDeleting] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportFailed, setExportFailed] = useState(false)

  async function onExport() {
    setExporting(true)
    setExportFailed(false)
    try {
      await downloadMyData()
    } catch {
      setExportFailed(true)
    } finally {
      setExporting(false)
    }
  }

  const [initial] = useState(() => initForm(profile))
  const [form, setForm] = useState<FormState>(initial)
  const [saved, setSaved] = useState(false)

  const set = (patch: Partial<FormState>) => {
    setForm((f) => ({ ...f, ...patch }))
    setSaved(false)
  }

  const changeUnit = (unit: WeightUnit) =>
    setForm((f) => {
      const conv = (v: string) => (v ? String(round1(fromKg(toKg(Number(v), f.weight_unit), unit))) : v)
      return { ...f, weight_unit: unit, current_weight: conv(f.current_weight), target_weight: conv(f.target_weight) }
    })

  const range = weightRange(form.weight_unit)
  const isLose = form.goal === 'lose'

  const errors = validate(form, range, isLose)
  const dirty = JSON.stringify(form) !== JSON.stringify(initial)
  const valid = Object.keys(errors).length === 0

  const mutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: (data) => {
      queryClient.setQueryData(['profile'], data)
      setSaved(true)
    },
  })

  const onSave = () => {
    if (!valid) return
    mutation.mutate(buildPayload(form, isLose))
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-28 pt-5">
      <header className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Volver"
            className="grid h-10 w-10 place-items-center rounded-full text-muted transition duration-200 ease-out-expo hover:bg-surface-2 hover:text-ink active:scale-[0.92]"
          >
            <ArrowLeft size={20} strokeWidth={2.25} />
          </button>
          <h1 className="display text-2xl font-semibold text-ink">Ajustes</h1>
        </div>
        <ThemeToggle />
      </header>

      <Section title="Tu objetivo" icon={Target}>
        <Row label="Razón de uso">
          <Select value={form.goal} onChange={(v) => set({ goal: v })} options={asSelect(GOAL_OPTIONS)} />
        </Row>
        {isLose && (
          <>
            <Row label="Peso objetivo">
              <NumberInput
                value={form.target_weight}
                onChange={(v) => set({ target_weight: v })}
                unit={form.weight_unit}
                min={range.min}
                max={range.max}
                invalid={!!errors.target_weight}
              />
            </Row>
            <Row label="Ritmo">
              <Select
                value={form.weekly_pace_kg}
                onChange={(v) => set({ weekly_pace_kg: v })}
                options={PACE_OPTIONS.map((o) => ({ value: o.value, label: `${o.label} · ${o.description}` }))}
              />
            </Row>
          </>
        )}
      </Section>

      <Section title="Datos físicos" icon={Ruler}>
        <Row label="Sexo biológico">
          <Select value={form.sex} onChange={(v) => set({ sex: v })} options={asSelect(SEX_OPTIONS)} />
        </Row>
        <Row label="Fecha de nacimiento" hint={form.birth_date ? undefined : 'Requerido'}>
          <DateInput value={form.birth_date} onChange={(v) => set({ birth_date: v })} />
        </Row>
        <Row label="Altura">
          <NumberInput
            value={form.height_cm}
            onChange={(v) => set({ height_cm: v })}
            unit="cm"
            min={100}
            max={250}
            invalid={!!errors.height_cm}
          />
        </Row>
        <Row label="Unidad de peso">
          <Segmented
            value={form.weight_unit}
            onChange={changeUnit}
            options={[
              { value: 'kg', label: 'kg' },
              { value: 'lb', label: 'lb' },
            ]}
          />
        </Row>
        <Row label="Peso actual">
          <NumberInput
            value={form.current_weight}
            onChange={(v) => set({ current_weight: v })}
            unit={form.weight_unit}
            min={range.min}
            max={range.max}
            invalid={!!errors.current_weight}
          />
        </Row>
      </Section>

      <Section title="Actividad y hábitos" icon={Dumbbell}>
        <Row label="Nivel de actividad">
          <Select
            value={form.activity_level}
            onChange={(v) => set({ activity_level: v })}
            options={asSelect(ACTIVITY_OPTIONS)}
          />
        </Row>
        <Row label="Ejercicio que suma al día" hint="La mitad es lo prudente: las kcal de ejercicio suelen estimarse de más">
          <Segmented
            value={form.exercise_credit_pct}
            onChange={(v) => set({ exercise_credit_pct: v })}
            options={[
              { value: '0', label: 'Nada' },
              { value: '50', label: 'La mitad' },
              { value: '100', label: 'Todo' },
            ]}
          />
        </Row>
        <Row label="Meta de agua">
          <NumberInput
            value={form.water_l}
            onChange={(v) => set({ water_l: v })}
            unit="L"
            min={0.5}
            max={8}
            step={0.1}
          />
        </Row>
        <Row label="Alimentación">
          <Select
            value={form.diet}
            onChange={(v) => set({ diet: v })}
            options={[{ value: '', label: 'Sin especificar' }, ...asSelect(DIET_OPTIONS)]}
          />
        </Row>
        <Row label="Comidas al día">
          <Select
            value={form.meals_per_day}
            onChange={(v) => set({ meals_per_day: v })}
            options={[{ value: '', label: '—' }, ...MEALS_OPTIONS.map((o) => ({ value: o.value, label: o.value }))]}
          />
        </Row>
        <Row label="Meta de sueño">
          <Select
            value={form.sleep_goal_hours}
            onChange={(v) => set({ sleep_goal_hours: v })}
            options={[{ value: '', label: '—' }, ...SLEEP_OPTIONS.map((o) => ({ value: o.value, label: `${o.value} h` }))]}
          />
        </Row>
        <Row label="Reloj / wearable">
          <Segmented
            value={form.has_sleep_tracker}
            onChange={(v) => set({ has_sleep_tracker: v })}
            options={[
              { value: '', label: '—' },
              { value: 'yes', label: 'Sí' },
              { value: 'no', label: 'No' },
            ]}
          />
        </Row>
      </Section>

      <Section title="Cuenta" icon={UserIcon}>
        <Row label="Correo">
          <span className="text-sm text-muted">{user?.email}</span>
        </Row>
        <AiPhotoRow />
        <AccountAction icon={Download} onClick={onExport} disabled={exporting}>
          {exporting ? 'Preparando tus datos…' : 'Descargar mis datos'}
        </AccountAction>
        <Link
          to="/privacidad"
          className="flex w-full items-center gap-2 py-3.5 text-sm font-semibold text-ink transition hover:text-brand-strong"
        >
          <ShieldCheck size={16} strokeWidth={2.25} />
          Política de privacidad
        </Link>
        <AccountAction icon={LogOut} onClick={() => void signOut()}>
          Cerrar sesión
        </AccountAction>
        <AccountAction icon={Trash2} onClick={() => setDeleting(true)} danger>
          Borrar mi cuenta
        </AccountAction>
      </Section>
      {exportFailed && (
        <p className="mt-3 rounded-xl bg-terracotta/10 px-3 py-2 text-sm font-medium text-ink" role="alert">
          No pudimos preparar la descarga. Intenta de nuevo.
        </p>
      )}
      <DeleteAccountDialog open={deleting} onClose={() => setDeleting(false)} />

      {mutation.isError && (
        <p className="mt-4 rounded-xl bg-terracotta/10 px-3 py-2 text-sm font-medium text-terracotta" role="alert">
          {parseAuthError(mutation.error)}
        </p>
      )}

      {/* Barra de guardado: aparece al haber cambios. */}
      {(dirty || saved) && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            {saved && !dirty ? (
              <p className="flex flex-1 items-center gap-1.5 text-sm font-medium text-brand-strong">
                <Check size={16} strokeWidth={2.5} /> Cambios guardados
              </p>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setForm(initial)}
                  className="rounded-xl px-4 py-2.5 text-sm font-medium text-muted transition hover:text-ink"
                >
                  Descartar
                </button>
                <button
                  type="button"
                  onClick={onSave}
                  disabled={!valid || mutation.isPending}
                  className="flex-1 rounded-xl bg-brand-strong px-4 py-2.5 font-semibold text-on-brand shadow-soft transition duration-200 ease-out-expo hover:brightness-[1.06] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {mutation.isPending ? 'Guardando…' : 'Guardar cambios'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function validate(f: FormState, range: { min: number; max: number }, isLose: boolean) {
  const e: Record<string, true> = {}
  const inRange = (v: string) => {
    const n = Number(v)
    return v !== '' && n >= range.min && n <= range.max
  }
  if (!f.goal) e.goal = true
  if (!f.sex) e.sex = true
  if (!f.birth_date) e.birth_date = true
  if (!f.height_cm || Number(f.height_cm) < 100 || Number(f.height_cm) > 250) e.height_cm = true
  if (!inRange(f.current_weight)) e.current_weight = true
  if (isLose && !inRange(f.target_weight)) e.target_weight = true
  return e
}

function buildPayload(f: FormState, isLose: boolean): ProfileDraft {
  const unit = f.weight_unit
  const payload: ProfileDraft = {
    goal: f.goal as ProfileDraft['goal'],
    sex: f.sex as ProfileDraft['sex'],
    birth_date: f.birth_date,
    height_cm: Number(f.height_cm),
    activity_level: f.activity_level as ProfileDraft['activity_level'],
    weight_unit: unit,
    current_weight_kg: toKg(Number(f.current_weight), unit).toFixed(1),
    water_goal_ml: f.water_l ? Math.round(Number(f.water_l) * 1000) : null,
    diet: f.diet as ProfileDraft['diet'],
    meals_per_day: f.meals_per_day ? Number(f.meals_per_day) : null,
    sleep_goal_hours: f.sleep_goal_hours || null,
    has_sleep_tracker: f.has_sleep_tracker === 'yes' ? true : f.has_sleep_tracker === 'no' ? false : null,
    exercise_credit_pct: Number(f.exercise_credit_pct) as ProfileDraft['exercise_credit_pct'],
  }
  if (isLose) {
    payload.target_weight_kg = toKg(Number(f.target_weight), unit).toFixed(1)
    payload.weekly_pace_kg = f.weekly_pace_kg
  }
  return payload
}

function Loader() {
  return (
    <div className="grid min-h-full place-items-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-brand" />
    </div>
  )
}
