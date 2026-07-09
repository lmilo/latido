import { Navigate } from 'react-router-dom'
import { useProfile } from '@/features/profile/api'
import { GOAL_LABEL } from '@/features/profile/options'
import type { BmiCategory, Metrics, Profile } from '@/features/profile/types'
import { useAuthStore } from '@/stores/auth'

const BMI_LABEL: Record<BmiCategory, string> = {
  bajo_peso: 'Bajo peso',
  normal: 'Peso normal',
  sobrepeso: 'Sobrepeso',
  obesidad: 'Obesidad',
}

export function DashboardPage() {
  const { data: profile, isLoading } = useProfile()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  if (isLoading) return <Loader />
  if (!profile) return <Loader />
  if (!profile.is_complete || !profile.metrics) return <Navigate to="/onboarding" replace />

  const nombre = (user?.full_name || user?.email || '').split(' ')[0] || user?.email
  const isLose = profile.goal === 'lose'

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <header className="mb-6 flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500">Hola, {nombre}</p>
          <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
            {isLose ? '🔥' : '🌱'} {GOAL_LABEL[profile.goal as 'lose' | 'maintain']}
          </span>
        </div>
        <button
          onClick={logout}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
        >
          Salir
        </button>
      </header>

      <TargetCard metrics={profile.metrics} isLose={isLose} />

      <MacrosRow metrics={profile.metrics} />

      <div className="mt-4 grid grid-cols-3 gap-3">
        <StatTile label="IMC" value={profile.metrics.bmi} hint={BMI_LABEL[profile.metrics.bmi_category]} />
        <StatTile label="Metabolismo basal" value={`${profile.metrics.bmr}`} hint="kcal/día en reposo" />
        <StatTile label="Gasto total" value={`${profile.metrics.tdee}`} hint="kcal/día (TDEE)" />
      </div>

      {isLose ? <WeightProgress profile={profile} /> : <MaintainCard />}

      <p className="mt-8 text-center text-xs leading-relaxed text-slate-400">
        Estas cifras son orientativas y no reemplazan el consejo de un profesional de la
        salud o nutrición.
      </p>
    </div>
  )
}

function TargetCard({ metrics, isLose }: { metrics: Metrics; isLose: boolean }) {
  // El registro de comidas llega en la Fase 2; por ahora consumido = 0.
  const consumed = 0
  const remaining = metrics.daily_calorie_target - consumed

  return (
    <section className="rounded-3xl bg-gradient-to-br from-brand-500 to-brand-700 p-6 text-white shadow-sm">
      <p className="text-sm font-medium text-white/80">
        {isLose ? 'Tu objetivo de hoy' : 'Tu día equilibrado'}
      </p>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-5xl font-bold tabular-nums">{remaining.toLocaleString('es-CO')}</span>
        <span className="text-lg text-white/80">kcal restantes</span>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/25">
        <div className="h-full rounded-full bg-white/90" style={{ width: '0%' }} />
      </div>
      <p className="mt-3 text-xs text-white/70">
        Objetivo {metrics.daily_calorie_target.toLocaleString('es-CO')} kcal · Consumido 0 ·
        el registro de comidas llega pronto.
      </p>
    </section>
  )
}

function MacrosRow({ metrics }: { metrics: Metrics }) {
  const items = [
    { label: 'Proteína', value: metrics.macros.protein_g, color: 'text-rose-600' },
    { label: 'Carbohidratos', value: metrics.macros.carbs_g, color: 'text-amber-600' },
    { label: 'Grasa', value: metrics.macros.fat_g, color: 'text-sky-600' },
  ]
  return (
    <div className="mt-4 grid grid-cols-3 gap-3">
      {items.map((m) => (
        <div key={m.label} className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
          <p className={`text-2xl font-semibold tabular-nums ${m.color}`}>{m.value}g</p>
          <p className="mt-0.5 text-xs text-slate-500">{m.label}</p>
        </div>
      ))}
    </div>
  )
}

function StatTile({ label, value, hint }: { label: string; value: string | number; hint: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-2xl font-semibold tabular-nums text-slate-900">{value}</p>
      <p className="mt-1 text-xs font-medium text-slate-700">{label}</p>
      <p className="text-xs text-slate-400">{hint}</p>
    </div>
  )
}

function WeightProgress({ profile }: { profile: Profile }) {
  const current = Number(profile.current_weight_kg)
  const target = Number(profile.target_weight_kg)
  const toGo = Math.max(current - target, 0)

  return (
    <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-medium text-slate-700">Progreso hacia tu meta</h2>
      <div className="mt-3 flex items-center justify-between text-sm">
        <div>
          <p className="text-2xl font-semibold tabular-nums text-slate-900">{current} kg</p>
          <p className="text-xs text-slate-400">Peso actual</p>
        </div>
        <span className="text-slate-300">→</span>
        <div className="text-right">
          <p className="text-2xl font-semibold tabular-nums text-brand-600">{target} kg</p>
          <p className="text-xs text-slate-400">Meta</p>
        </div>
      </div>
      <p className="mt-3 text-sm text-slate-500">
        {toGo > 0
          ? `Te faltan ${toGo.toFixed(1)} kg. Vas bien, un paso a la vez.`
          : '¡Alcanzaste tu meta! 🎉'}
      </p>
    </section>
  )
}

function MaintainCard() {
  return (
    <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-medium text-slate-700">Tu racha de hábitos</h2>
      <p className="mt-2 text-sm text-slate-500">
        Lo importante es la consistencia, no la perfección. Registra tus días y construye una
        racha sostenible. (El seguimiento de rachas llega con el registro diario.)
      </p>
    </section>
  )
}

function Loader() {
  return (
    <div className="grid min-h-full place-items-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-brand-500" />
    </div>
  )
}
