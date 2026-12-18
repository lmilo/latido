import { useMutation } from '@tanstack/react-query'
import { TriangleAlert } from 'lucide-react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { deleteAccount } from '@/features/auth/api'
import { parseAuthError } from '@/features/auth/authError'
import { useAuthStore } from '@/stores/auth'

/** Confirmación de borrado de cuenta. <dialog> nativo: foco, trampa de foco y
 * Escape los da el navegador. */
export function DeleteAccountDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const email = useAuthStore((s) => s.user?.email ?? '')
  const [password, setPassword] = useState('')
  const mutation = useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => navigate('/login', { replace: true, state: { deleted: true } }),
  })

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    mutation.mutate(password)
  }

  return (
    <dialog
      ref={ref}
      onClose={() => {
        setPassword('')
        mutation.reset()
        onClose()
      }}
      aria-labelledby="borrar-titulo"
      className="w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-line bg-surface p-0 text-ink shadow-lift backdrop:bg-ink/40"
    >
      <form onSubmit={onSubmit} className="p-6">
        <h2 id="borrar-titulo" className="display flex items-center gap-2 text-xl font-semibold">
          <TriangleAlert size={20} strokeWidth={2.25} className="text-danger" />
          Borrar tu cuenta
        </h2>
        <p className="mt-2 text-sm text-muted">
          Se borran tu cuenta, tu perfil y todos tus registros de comida, peso, agua y ejercicio. No
          se puede deshacer. Si quieres conservarlos, descárgalos antes.
        </p>
        {/* Para gestores de contraseñas: qué cuenta se confirma. */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <label className="mt-4 block">
          <span className="mb-1.5 block text-sm font-medium">Escribe tu contraseña para confirmar</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-line bg-surface-2/60 px-3.5 py-2.5 outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
        </label>
        {mutation.isError && (
          <p className="mt-3 rounded-xl bg-terracotta/10 px-3 py-2 text-sm font-medium text-ink" role="alert">
            {parseAuthError(mutation.error)}
          </p>
        )}
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="flex-1 rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-2"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!password || mutation.isPending}
            className="flex-1 rounded-xl bg-danger px-4 py-2.5 text-sm font-semibold text-on-danger transition hover:brightness-110 disabled:opacity-50"
          >
            {mutation.isPending ? 'Borrando…' : 'Borrar todo'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
