import type { ReactNode } from 'react'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'

interface Props {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}

export function AuthShell({ title, subtitle, children, footer }: Props) {
  return (
    <div className="relative flex min-h-full items-center justify-center overflow-hidden px-4 py-12">
      {/* Formas orgánicas de fondo: profundidad y calidez, sin ruido visual. */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand/20 blur-3xl" />
        <div className="absolute -bottom-32 -right-16 h-80 w-80 rounded-full bg-olive/20 blur-3xl" />
        <div className="absolute right-1/4 top-1/3 h-40 w-40 rounded-full bg-terracotta/10 blur-3xl" />
      </div>

      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo />
          <h1 className="display mt-7 text-[1.75rem] font-semibold leading-tight text-ink">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
        </div>

        <div className="rounded-4xl border border-line bg-surface p-6 shadow-lift">
          {children}
        </div>

        <p className="mt-6 text-center text-sm text-muted">{footer}</p>
      </div>
    </div>
  )
}

export function Field({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      <input
        className="w-full rounded-xl border border-line bg-surface-2/60 px-3.5 py-2.5 text-ink shadow-sm outline-none transition duration-200 ease-out-expo placeholder:text-muted/60 focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/15 disabled:opacity-60"
        {...props}
      />
    </label>
  )
}

export function SubmitButton({
  loading,
  disabled = false,
  children,
}: {
  loading: boolean
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className="w-full rounded-xl bg-brand-strong px-4 py-2.5 font-semibold text-on-brand shadow-soft transition duration-200 ease-out-expo hover:brightness-[1.06] focus:outline-none focus:ring-4 focus:ring-brand/25 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? 'Un momento…' : children}
    </button>
  )
}
