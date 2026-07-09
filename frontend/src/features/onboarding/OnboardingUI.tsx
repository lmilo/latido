import { ArrowLeft, Check, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function StepFrame({
  step,
  total,
  onBack,
  title,
  help,
  children,
  footer,
}: {
  step: number
  total: number
  onBack?: () => void
  title: string
  help?: string
  children: ReactNode
  footer?: ReactNode
}) {
  const progress = Math.round(((step + 1) / total) * 100)

  return (
    <div className="flex min-h-full flex-col px-4 py-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            disabled={!onBack}
            aria-label="Atrás"
            className="grid h-9 w-9 place-items-center rounded-full text-muted transition duration-200 ease-out-expo hover:bg-surface-2 hover:text-ink active:scale-[0.92] disabled:invisible"
          >
            <ArrowLeft size={18} strokeWidth={2.25} />
          </button>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out-expo"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="w-9 text-right text-xs font-semibold tabular-nums text-muted">
            {step + 1}/{total}
          </span>
        </div>
      </div>

      <div key={step} className="animate-step mx-auto flex w-full max-w-md flex-1 flex-col">
        <h1 className="display text-[1.6rem] font-semibold leading-tight text-ink">{title}</h1>
        {help && <p className="mt-2.5 text-sm leading-relaxed text-muted">{help}</p>}
        <div className="mt-8 flex-1">{children}</div>
        {footer && <div className="mt-6 pb-4">{footer}</div>}
      </div>
    </div>
  )
}

export function OptionCard({
  label,
  description,
  icon: Icon,
  selected,
  index = 0,
  onClick,
}: {
  label: string
  description?: string
  icon: LucideIcon
  selected: boolean
  index?: number
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ animationDelay: `${index * 55}ms` }}
      className={`animate-rise flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition duration-200 ease-out-expo active:scale-[0.99] ${
        selected
          ? 'border-brand bg-brand-soft shadow-soft'
          : 'border-line bg-surface hover:border-brand/40 hover:bg-surface-2/50'
      }`}
    >
      <span
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors duration-200 ${
          selected ? 'bg-brand text-on-brand' : 'bg-surface-2 text-brand'
        }`}
      >
        <Icon size={20} strokeWidth={2} />
      </span>
      <span className="flex-1">
        <span className="block font-semibold text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-sm text-muted">{description}</span>}
      </span>
      <span
        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors duration-200 ${
          selected ? 'border-brand bg-brand text-on-brand' : 'border-line'
        }`}
      >
        {selected && <Check size={12} strokeWidth={3} />}
      </span>
    </button>
  )
}

export function NumberField({
  value,
  onChange,
  unit,
  autoFocus,
  min,
  max,
  step = 'any',
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  unit: string
  autoFocus?: boolean
  min?: number
  max?: number
  step?: number | 'any'
  placeholder?: string
}) {
  return (
    <div className="flex items-baseline justify-center gap-3 rounded-3xl border border-line bg-surface px-4 py-10 shadow-soft">
      <input
        // eslint-disable-next-line jsx-a11y/no-autofocus
        autoFocus={autoFocus}
        type="number"
        inputMode="decimal"
        value={value}
        min={min}
        max={max}
        step={step}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="display w-40 border-0 bg-transparent text-center text-6xl font-semibold tabular-nums text-ink outline-none placeholder:text-muted/40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <span className="text-lg font-medium text-muted">{unit}</span>
    </div>
  )
}

export function UnitToggle({
  unit,
  onChange,
}: {
  unit: 'kg' | 'lb'
  onChange: (u: 'kg' | 'lb') => void
}) {
  return (
    <div className="mb-6 flex justify-center">
      <div className="inline-flex rounded-full border border-line bg-surface-2 p-1 text-sm">
        {(['kg', 'lb'] as const).map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => onChange(u)}
            className={`rounded-full px-5 py-1.5 font-semibold transition duration-200 ease-out-expo active:scale-[0.96] ${
              unit === u ? 'bg-brand text-on-brand shadow-soft' : 'text-muted hover:text-ink'
            }`}
          >
            {u}
          </button>
        ))}
      </div>
    </div>
  )
}

export function SkipButton({ onClick, children = 'Omitir por ahora' }: { onClick: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mx-auto mt-4 block text-sm font-medium text-muted underline-offset-4 transition hover:text-ink hover:underline"
    >
      {children}
    </button>
  )
}

export function ContinueButton({
  disabled,
  loading,
  children = 'Continuar',
  onClick,
}: {
  disabled?: boolean
  loading?: boolean
  children?: ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className="w-full rounded-xl bg-brand-strong px-4 py-3 font-semibold text-on-brand shadow-soft transition duration-200 ease-out-expo hover:brightness-[1.06] focus:outline-none focus:ring-4 focus:ring-brand/25 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
    >
      {loading ? 'Guardando…' : children}
    </button>
  )
}
