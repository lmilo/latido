import { useQuery } from '@tanstack/react-query'
import { fetchMe } from '@/features/auth/api'
import { useAuthStore } from '@/stores/auth'

export function DashboardPage() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  // Revalida la sesión contra el backend (y confirma que el token sirve).
  const { data } = useQuery({ queryKey: ['me'], queryFn: fetchMe })
  const nombre = (data ?? user)?.full_name || (data ?? user)?.email

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">Hola,</p>
          <h1 className="text-xl font-semibold text-slate-900">{nombre}</h1>
        </div>
        <button
          onClick={logout}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
        >
          Salir
        </button>
      </header>

      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          ✓
        </div>
        <h2 className="font-medium text-slate-900">Sesión iniciada</h2>
        <p className="mt-1 text-sm text-slate-500">
          Aquí irá tu objetivo del día, el registro de comidas y tu progreso.
          <br />
          (Fase 1 del roadmap: onboarding y métricas.)
        </p>
      </div>
    </div>
  )
}
