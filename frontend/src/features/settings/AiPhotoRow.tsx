import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { setAiPhotoConsent } from '@/features/auth/api'
import { useAuthStore } from '@/stores/auth'
import { Row } from './SettingsUI'

/** Estado de la autorización para enviar fotos a la IA, revocable aquí. */
export function AiPhotoRow() {
  const consented = useAuthStore((s) => s.user?.ai_photo_consent === true)
  const setUser = useAuthStore((s) => s.setUser)
  const revoke = useMutation({ mutationFn: () => setAiPhotoConsent(false), onSuccess: setUser })

  return (
    <Row
      label="Fotos con IA"
      hint={
        revoke.isError
          ? 'No pudimos revocarla. Intenta de nuevo.'
          : consented
            ? 'Autorizaste enviar fotos de comida a Google'
            : 'No autorizado: solo registras a mano'
      }
    >
      {consented ? (
        <button
          type="button"
          onClick={() => revoke.mutate()}
          disabled={revoke.isPending}
          className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-danger transition hover:bg-surface-2 disabled:opacity-60"
        >
          {revoke.isPending ? 'Revocando…' : 'Revocar'}
        </button>
      ) : (
        <Link to="/registrar/foto" className="text-sm font-semibold text-brand-strong underline-offset-2 hover:underline">
          Activar
        </Link>
      )}
    </Row>
  )
}
