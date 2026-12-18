import { useMutation, useQuery } from '@tanstack/react-query'
import { ShieldCheck } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { acceptConsent, fetchMe, signOut } from '@/features/auth/api'
import { parseAuthError } from '@/features/auth/authError'
import { AuthShell, SubmitButton } from '@/features/auth/AuthShell'
import { useAuthStore } from '@/stores/auth'
import { ConsentCheckbox } from './ConsentCheckbox'

/** Sin la autorización vigente (Ley 1581) no se muestra ningún dato de
 * salud: cuentas anteriores a la política o tras un cambio de versión. */
export function ConsentGate({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const known = user?.consent_current

  // Sesiones guardadas antes de existir el campo: se confirma con el servidor.
  const me = useQuery({
    queryKey: ['me', 'consent'],
    queryFn: async () => {
      const fresh = await fetchMe()
      setUser(fresh)
      return fresh
    },
    enabled: known === undefined,
  })

  if (known === true) return <>{children}</>
  if (known === undefined && me.isPending) return null
  return <ConsentScreen />
}

function ConsentScreen() {
  const setUser = useAuthStore((s) => s.setUser)
  const [checked, setChecked] = useState(false)
  const mutation = useMutation({ mutationFn: acceptConsent, onSuccess: setUser })

  return (
    <AuthShell
      title="Antes de seguir"
      subtitle="Actualizamos cómo cuidamos tus datos"
      footer={
        <button type="button" onClick={() => void signOut()} className="font-semibold text-brand-strong hover:underline">
          Cerrar sesión
        </button>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          mutation.mutate()
        }}
      >
        <p className="flex gap-2 text-sm text-ink">
          <ShieldCheck size={18} strokeWidth={2.25} className="mt-0.5 shrink-0 text-brand-strong" />
          Tus datos de salud son sensibles. Necesitamos tu autorización para seguir usándolos.
        </p>
        <ConsentCheckbox checked={checked} onChange={setChecked} />
        {mutation.isError && (
          <p className="rounded-xl bg-terracotta/10 px-3 py-2 text-sm font-medium text-terracotta" role="alert">
            {parseAuthError(mutation.error)}
          </p>
        )}
        <SubmitButton loading={mutation.isPending} disabled={!checked}>
          Autorizo y continúo
        </SubmitButton>
      </form>
    </AuthShell>
  )
}
