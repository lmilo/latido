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
            className="grid h-9 w-9 place-items-center rounded-full text-slate-500 transition hover:bg-slate-200/70 disabled:invisible"
          >
            ←
          </button>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-brand-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="w-10 text-right text-xs font-medium tabular-nums text-slate-400">
            {step + 1}/{total}
          </span>
        </div>
      </div>

      <div key={step} className="animate-step mx-auto flex w-full max-w-md flex-1 flex-col">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {help && <p className="mt-2 text-sm leading-relaxed text-slate-500">{help}</p>}
        <div className="mt-8 flex-1">{children}</div>
        {footer && <div className="mt-6 pb-4">{footer}</div>}
      </div>
    </div>
  )
}

export function OptionCard({
  label,
  description,
  emoji,
  selected,
  onClick,
}: {
  label: string
  description?: string
  emoji?: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${
        selected
          ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
      }`}
    >
      {emoji && <span className="text-2xl">{emoji}</span>}
      <span className="flex-1">
        <span className="block font-medium text-slate-900">{label}</span>
        {description && (
          <span className="mt-0.5 block text-sm text-slate-500">{description}</span>
        )}
      </span>
      <span
        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
          selected ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-300'
        }`}
      >
        {selected && <span className="text-xs">✓</span>}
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
    <div className="flex items-baseline justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-8">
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
        className="w-40 border-0 bg-transparent text-center text-5xl font-semibold tabular-nums text-slate-900 outline-none placeholder:text-slate-300 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <span className="text-lg font-medium text-slate-400">{unit}</span>
    </div>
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
      className="w-full rounded-xl bg-brand-500 px-4 py-3 font-medium text-white shadow-sm transition hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/40 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {loading ? 'Guardando…' : children}
    </button>
  )
}
