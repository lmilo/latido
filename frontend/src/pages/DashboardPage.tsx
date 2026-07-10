import {
  Activity,
  BedDouble,
  Droplet,
  Droplets,
  Egg,
  Flame,
  Info,
  type LucideIcon,
  Moon,
  Plus,
  Salad,
  Scale,
  Settings,
  Sprout,
  Target,
  Trophy,
  Utensils,
  Watch,
  Wheat,
} from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { todayLocal, useMeals } from '@/features/nutrition/api'
import { TodayMeals } from '@/features/nutrition/TodayMeals'
import { TodayActivity } from '@/features/tracking/TodayActivity'
import { useProfile } from '@/features/profile/api'
import { DIET_LABEL, GOAL_LABEL } from '@/features/profile/options'
import type { BmiCategory, Metrics, Profile } from '@/features/profile/types'
import { fromKg } from '@/lib/units'
import { useAuthStore } from '@/stores/auth'

interface Consumed {
  kcal: number
  protein: number
  carbs: number
  fat: number
}

const BMI_LABEL: Record<BmiCategory, string> = {
  bajo_peso: 'Bajo peso',
  normal: 'Peso normal',
  sobrepeso: 'Sobrepeso',
  obesidad: 'Obesidad',
}

const round1 = (n: number) => Math.round(n * 10) / 10

export function DashboardPage() {
  const { data: profile, isLoading } = useProfile()
  const user = useAuthStore((s) => s.user)
  const today = todayLocal()
  const { data: meals } = useMeals(today)

  if (isLoading || !profile) return <Loader />
  if (!profile.is_complete || !profile.metrics) return <Navigate to="/onboarding" replace />

  const nombre = (user?.full_name || user?.email || '').split(' ')[0] || user?.email
  const isLose = profile.goal === 'lose'

  const entries = meals ?? []
  const consumed: Consumed = entries.reduce(
    (a, m) => ({
      kcal: a.kcal + Number(m.kcal),
      protein: a.protein + Number(m.protein_g),
      carbs: a.carbs + Number(m.carbs_g),
      fat: a.fat + Number(m.fat_g),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  )

  return (
    <div className="mx-auto max-w-2xl px-4 pb-16 pt-5">
      <header className="mb-7 flex items-center justify-between">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/ajustes"
            aria-label="Ajustes"
            className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-muted shadow-soft transition duration-200 ease-out-expo hover:text-ink active:scale-[0.94]"
          >
            <Settings size={18} strokeWidth={2} />
          </Link>
        </div>
      </header>

      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-muted">
          Hola, <span className="font-semibold text-ink">{nombre}</span>
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-strong">
          {isLose ? <Flame size={13} strokeWidth={2.5} /> : <Sprout size={13} strokeWidth={2.5} />}
          {GOAL_LABEL[profile.goal as 'lose' | 'maintain']}
        </span>
      </div>

      <TargetCard metrics={profile.metrics} isLose={isLose} consumed={consumed.kcal} />

      <MacrosRow metrics={profile.metrics} consumed={consumed} />

      <TodayMeals meals={entries} date={today} />

      <div className="mt-6 grid grid-cols-3 gap-3">
        <StatTile icon={Scale} label="IMC" value={profile.metrics.bmi} hint={BMI_LABEL[profile.metrics.bmi_category]} />
        <StatTile icon={BedDouble} label="Basal" value={profile.metrics.bmr} hint="kcal en reposo" />
        <StatTile icon={Activity} label="Gasto total" value={profile.metrics.tdee} hint="kcal/día" />
      </div>

      <HydrationCard profile={profile} />

      {isLose ? <WeightProgress profile={profile} /> : <MaintainCard />}

      <TodayActivity date={today} />

      <HabitsStrip profile={profile} />

      <p className="mt-8 flex items-start justify-center gap-1.5 text-center text-xs leading-relaxed text-muted">
        <Info size={13} strokeWidth={2} className="mt-0.5 shrink-0" />
        <span className="max-w-sm">
          Estas cifras son orientativas y no reemplazan el consejo de un profesional de la
          salud o nutrición.
        </span>
      </p>

      <Link
        to="/registrar"
        aria-label="Registrar comida"
        className="fixed bottom-6 right-6 z-20 grid h-14 w-14 place-items-center rounded-full bg-brand-strong text-on-brand shadow-lift transition duration-200 ease-out-expo hover:brightness-[1.06] active:scale-95"
      >
        <Plus size={24} strokeWidth={2.5} />
      </Link>
    </div>
  )
}

function TargetCard({
  metrics,
  isLose,
  consumed,
}: {
  metrics: Metrics
  isLose: boolean
  consumed: number
}) {
  const target = metrics.daily_calorie_target
  const remaining = target - consumed
  const over = remaining < 0
  const pct = Math.min(Math.max((consumed / target) * 100, 0), 100)

  return (
    <section className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-[#1f8a54] to-[#0e5a33] p-6 text-white shadow-plate">
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/10" />
      <div aria-hidden className="pointer-events-none absolute -bottom-16 -right-4 h-40 w-40 rounded-full bg-white/[0.06]" />

      <div className="relative">
        <div className="flex items-center gap-2 text-sm font-medium text-white/80">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-white/15">
            <Flame size={15} strokeWidth={2.25} />
          </span>
          {isLose ? 'Tu objetivo de hoy' : 'Tu día equilibrado'}
        </div>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="display text-6xl font-semibold tabular-nums">
            {Math.abs(Math.round(remaining)).toLocaleString('es-CO')}
          </span>
          <span className="text-lg text-white/80">{over ? 'kcal de más' : 'kcal restantes'}</span>
        </div>

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-white/95 transition-[width] duration-500 ease-out"
            style={{ width: `${Math.max(pct, 1.5)}%` }}
          />
        </div>
        <p className="mt-3 text-xs text-white/75">
          Objetivo {target.toLocaleString('es-CO')} kcal · Consumido{' '}
          {Math.round(consumed).toLocaleString('es-CO')} kcal
        </p>
      </div>
    </section>
  )
}

const MACROS = [
  { key: 'protein_g', ckey: 'protein', label: 'Proteína', icon: Egg, tint: 'text-terracotta bg-terracotta/12' },
  { key: 'carbs_g', ckey: 'carbs', label: 'Carbohidratos', icon: Wheat, tint: 'text-honey bg-honey/12' },
  { key: 'fat_g', ckey: 'fat', label: 'Grasa', icon: Droplet, tint: 'text-olive bg-olive/15' },
] as const

function MacrosRow({ metrics, consumed }: { metrics: Metrics; consumed: Consumed }) {
  return (
    <div className="mt-4 grid grid-cols-3 gap-3">
      {MACROS.map((m) => (
        <div key={m.key} className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
          <span className={`grid h-9 w-9 place-items-center rounded-lg ${m.tint}`}>
            <m.icon size={17} strokeWidth={2.25} />
          </span>
          <p className="display mt-3 text-2xl font-semibold tabular-nums text-ink">
            {Math.round(consumed[m.ckey])}
            <span className="text-base font-normal text-muted">/{metrics.macros[m.key]}g</span>
          </p>
          <p className="mt-0.5 text-xs text-muted">{m.label}</p>
        </div>
      ))}
    </div>
  )
}

function StatTile({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon
  label: string
  value: string | number
  hint: string
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-soft text-brand-strong">
        <Icon size={17} strokeWidth={2.25} />
      </span>
      <p className="display mt-3 text-2xl font-semibold tabular-nums text-ink">{value}</p>
      <p className="text-xs font-medium text-ink">{label}</p>
      <p className="text-xs text-muted">{hint}</p>
    </div>
  )
}

function HydrationCard({ profile }: { profile: Profile }) {
  const goalMl = profile.water_goal_ml ?? profile.metrics?.suggested_water_ml ?? 0
  if (!goalMl) return null
  const liters = (goalMl / 1000).toFixed(goalMl % 1000 === 0 ? 0 : 1)
  const glasses = Math.round(goalMl / 250)

  return (
    <section className="mt-4 rounded-2xl border border-line bg-surface p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-sky-500/12 text-sky-500">
            <Droplets size={17} strokeWidth={2.25} />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink">Hidratación</h2>
            <p className="text-xs text-muted">≈ {glasses} vasos al día</p>
          </div>
        </div>
        <p className="display text-2xl font-semibold tabular-nums text-ink">
          {liters}
          <span className="text-base font-normal text-muted"> L</span>
        </p>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-sky-500/70" style={{ width: '0%' }} />
      </div>
      <p className="mt-2 text-xs text-muted">Registro de consumo diario, pronto.</p>
    </section>
  )
}

function WeightProgress({ profile }: { profile: Profile }) {
  const unit = profile.weight_unit
  const current = round1(fromKg(Number(profile.current_weight_kg), unit))
  const target = round1(fromKg(Number(profile.target_weight_kg), unit))
  const toGo = Math.max(round1(current - target), 0)
  const achieved = toGo <= 0

  return (
    <Link
      to="/peso"
      className="mt-4 block rounded-2xl border border-line bg-surface p-5 shadow-soft transition duration-200 ease-out-expo hover:border-brand/40 active:scale-[0.99]"
    >
      <h2 className="text-sm font-semibold text-ink">Progreso hacia tu meta</h2>
      <div className="mt-4 flex items-center justify-between">
        <div>
          <p className="display text-3xl font-semibold tabular-nums text-ink">
            {current}
            <span className="text-lg text-muted"> {unit}</span>
          </p>
          <p className="text-xs text-muted">Peso actual</p>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-soft text-brand-strong">
          <Target size={17} strokeWidth={2.25} />
        </span>
        <div className="text-right">
          <p className="display text-3xl font-semibold tabular-nums text-brand-strong">
            {target}
            <span className="text-lg text-muted"> {unit}</span>
          </p>
          <p className="text-xs text-muted">Meta</p>
        </div>
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-sm text-muted">
        {achieved ? (
          <>
            <Trophy size={15} strokeWidth={2} className="text-honey" />
            ¡Alcanzaste tu meta! Ahora toca sostenerla.
          </>
        ) : (
          `Te faltan ${toGo} ${unit}. Vas bien, un paso a la vez.`
        )}
      </p>
    </Link>
  )
}

function MaintainCard() {
  return (
    <Link
      to="/peso"
      className="mt-4 block rounded-2xl border border-line bg-surface p-5 shadow-soft transition duration-200 ease-out-expo hover:border-brand/40 active:scale-[0.99]"
    >
      <div className="flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-soft text-brand-strong">
          <Sprout size={17} strokeWidth={2.25} />
        </span>
        <h2 className="text-sm font-semibold text-ink">Tu peso</h2>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Registra tu peso y sigue tu tendencia en el tiempo, sin obsesionarte con la báscula.
      </p>
    </Link>
  )
}

function HabitsStrip({ profile }: { profile: Profile }) {
  const chips: { icon: LucideIcon; label: string }[] = []
  if (profile.diet) chips.push({ icon: Salad, label: DIET_LABEL[profile.diet] })
  if (profile.meals_per_day) chips.push({ icon: Utensils, label: `${profile.meals_per_day} comidas` })
  if (profile.sleep_goal_hours)
    chips.push({ icon: Moon, label: `${Number(profile.sleep_goal_hours)} h de sueño` })
  if (profile.has_sleep_tracker) chips.push({ icon: Watch, label: 'Wearable' })

  if (chips.length === 0) return null

  return (
    <section className="mt-4">
      <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted">
        Tus hábitos
      </h2>
      <div className="flex flex-wrap gap-2">
        {chips.map((c) => (
          <span
            key={c.label}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink shadow-soft"
          >
            <c.icon size={14} strokeWidth={2} className="text-brand-strong" />
            {c.label}
          </span>
        ))}
      </div>
    </section>
  )
}

function Loader() {
  return (
    <div className="grid min-h-full place-items-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-brand" />
    </div>
  )
}
