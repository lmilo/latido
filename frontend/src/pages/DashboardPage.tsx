import {
  Activity,
  BedDouble,
  Droplet,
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
import { HydrationCard } from '@/features/tracking/HydrationCard'
import { TodayActivity } from '@/features/tracking/TodayActivity'
import { usePlan } from '@/features/plan/api'
import { PlanCard } from '@/features/plan/PlanCard'
import type { Plan, Projection } from '@/features/plan/types'
import { useProfile } from '@/features/profile/api'
import { DIET_LABEL, GOAL_LABEL } from '@/features/profile/options'
import type { BmiCategory, Metrics, Profile } from '@/features/profile/types'
import { formatDecimal, formatKcal, formatLongDate } from '@/lib/format'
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
  const { data: plan } = usePlan(today, !!profile?.is_complete)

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

      <TargetCard metrics={profile.metrics} plan={plan} isLose={isLose} consumed={consumed.kcal} />

      <MacrosRow metrics={profile.metrics} consumed={consumed} />

      <TodayMeals meals={entries} date={today} />

      {plan && <PlanCard plan={plan} meals={entries} unit={profile.weight_unit} />}

      <div className="mt-6 grid grid-cols-3 gap-3">
        <StatTile icon={Scale} label="IMC" value={profile.metrics.bmi} hint={BMI_LABEL[profile.metrics.bmi_category]} />
        <StatTile icon={BedDouble} label="Basal" value={profile.metrics.bmr} hint="kcal en reposo" />
        <StatTile icon={Activity} label="Gasto total" value={profile.metrics.tdee} hint="kcal/día" />
      </div>

      <HydrationCard
        goalMl={profile.water_goal_ml ?? profile.metrics.suggested_water_ml}
        date={today}
      />

      {isLose ? <WeightProgress profile={profile} projection={plan?.projection ?? null} /> : <MaintainCard />}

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
  plan,
  isLose,
  consumed,
}: {
  metrics: Metrics
  plan?: Plan
  isLose: boolean
  consumed: number
}) {
  // El ejercicio registrado hoy amplía el objetivo (según el % elegido).
  const target = plan?.target_with_exercise ?? metrics.daily_calorie_target
  const credit = plan?.exercise.credit_kcal ?? 0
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
            {formatKcal(Math.abs(remaining))}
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
          Objetivo {formatKcal(target)} kcal
          {credit > 0 && ` (${formatKcal(target - credit)} + ${formatKcal(credit)} por ejercicio)`} · Consumido{' '}
          {formatKcal(consumed)} kcal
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

function WeightProgress({ profile, projection }: { profile: Profile; projection: Projection | null }) {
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
            {formatDecimal(current)}
            <span className="text-lg text-muted"> {unit}</span>
          </p>
          <p className="text-xs text-muted">Peso actual</p>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-soft text-brand-strong">
          <Target size={17} strokeWidth={2.25} />
        </span>
        <div className="text-right">
          <p className="display text-3xl font-semibold tabular-nums text-brand-strong">
            {formatDecimal(target)}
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
          `Te faltan ${formatDecimal(toGo)} ${unit}. Vas bien, un paso a la vez.`
        )}
      </p>
      {!achieved && projection && <ProjectionNote projection={projection} profile={profile} />}
    </Link>
  )
}

function ProjectionNote({ projection, profile }: { projection: Projection; profile: Profile }) {
  const unit = profile.weight_unit
  const pace = formatDecimal(round2(fromKg(Number(profile.weekly_pace_kg), unit)))

  if (projection.status === 'sin_ritmo') {
    return <p className="mt-2 text-sm text-muted">Elige un ritmo en Ajustes para ver una fecha estimada.</p>
  }
  if (projection.status !== 'ok' || !projection.eta) {
    return (
      <p className="mt-2 text-sm text-muted">
        Con tu perfil actual no sale una fecha razonable. Revisa tu meta y tu ritmo en Ajustes.
      </p>
    )
  }
  return (
    <div className="mt-3 border-t border-line pt-3 text-sm">
      <p className="text-ink">
        Fecha estimada: <strong className="font-semibold">{formatLongDate(projection.eta)}</strong>
        <span className="text-muted"> · {projection.weeks} semanas</span>
      </p>
      <p className="mt-1 text-muted">
        {projection.limited_by_floor
          ? `Tu ritmo de ${pace} ${unit} por semana pediría comer menos que tu metabolismo basal, y Latido no baja de ahí. Por eso cuenta con unos ${formatDecimal(round2(fromKg(projection.first_week_loss_kg, unit)))} ${unit} por semana.`
          : `Al ritmo de ${pace} ${unit} por semana. Es una estimación: el cuerpo no baja en línea recta.`}
      </p>
    </div>
  )
}

const round2 = (n: number) => Math.round(n * 100) / 100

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
