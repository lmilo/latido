import { useMutation } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ConsentCheckbox } from '@/features/legal/ConsentCheckbox'
import { useAuthStore } from '@/stores/auth'
import { register } from './api'
import { AuthShell, Field, SubmitButton } from './AuthShell'
import { parseAuthError } from './authError'

export function RegisterPage() {
  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [consent, setConsent] = useState(false)

  const mutation = useMutation({
    mutationFn: register,
    onSuccess: (data) => {
      setSession(data)
      navigate('/', { replace: true })
    },
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    mutation.mutate({ full_name: fullName, email, password, accepts_health_data: consent })
  }

  return (
    <AuthShell
      title="Crea tu cuenta"
      subtitle="Empieza con la comida que de verdad comes"
      footer={
        <>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="font-semibold text-brand-strong hover:underline">
            Ingresa
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field
          label="Nombre completo"
          type="text"
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Ana Pérez"
        />
        <Field
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@correo.com"
        />
        <Field
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mínimo 8 caracteres"
        />

        <ConsentCheckbox checked={consent} onChange={setConsent} />

        {mutation.isError && (
          <p
            className="rounded-xl bg-terracotta/10 px-3 py-2 text-sm font-medium text-terracotta"
            role="alert"
          >
            {parseAuthError(mutation.error)}
          </p>
        )}

        <SubmitButton loading={mutation.isPending} disabled={!consent}>
          Crear cuenta
        </SubmitButton>
      </form>
    </AuthShell>
  )
}
