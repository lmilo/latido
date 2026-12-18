import { ChevronDown, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon: LucideIcon
  children: ReactNode
}) {
  return (
    <section className="mt-4 rounded-2xl border border-line bg-surface px-4 shadow-soft">
      <h2 className="flex items-center gap-2 pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-muted">
        <Icon size={14} strokeWidth={2.25} />
        {title}
      </h2>
      <div className="divide-y divide-line/60">{children}</div>
    </section>
  )
}

export function Row({
  label,
  children,
  hint,
}: {
  label: string
  children: ReactNode
  hint?: string
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <span className="block text-sm font-medium text-ink">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

interface SelectOption {
  value: string
  label: string
}

export function Select({
  value,
  onChange,
  options,
}: {
  value: string
  onChange: (v: string) => void
  options: SelectOption[]
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none rounded-lg border border-line bg-surface-2/60 py-2 pl-3 pr-9 text-sm font-medium text-ink outline-none transition duration-200 ease-out-expo focus:border-brand focus:ring-4 focus:ring-brand/15"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={15}
        strokeWidth={2.25}
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted"
      />
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
}) {
  return (
    <div className="inline-flex rounded-lg border border-line bg-surface-2 p-0.5 text-sm">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-md px-3 py-1.5 font-semibold transition duration-200 ease-out-expo active:scale-[0.96] ${
            value === o.value ? 'bg-brand text-on-brand shadow-soft' : 'text-muted hover:text-ink'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function NumberInput({
  value,
  onChange,
  unit,
  min,
  max,
  step = 'any',
  invalid,
}: {
  value: string
  onChange: (v: string) => void
  unit?: string
  min?: number
  max?: number
  step?: number | 'any'
  invalid?: boolean
}) {
  return (
    <div className="flex items-center gap-1.5">
      <input
        type="number"
        inputMode="decimal"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(e.target.value)}
        className={`w-20 rounded-lg border bg-surface-2/60 px-2.5 py-2 text-right text-sm font-medium tabular-nums text-ink outline-none transition duration-200 ease-out-expo focus:ring-4 [appearance:textfield] focus:ring-brand/15 [&::-webkit-inner-spin-button]:appearance-none ${
          invalid ? 'border-terracotta' : 'border-line focus:border-brand'
        }`}
      />
      {unit && <span className="w-6 text-sm text-muted">{unit}</span>}
    </div>
  )
}

export function DateInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="date"
      max={new Date().toISOString().slice(0, 10)}
      min="1920-01-01"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-lg border border-line bg-surface-2/60 px-2.5 py-2 text-sm font-medium text-ink outline-none transition duration-200 ease-out-expo focus:border-brand focus:ring-4 focus:ring-brand/15"
    />
  )
}

export function AccountAction({
  icon: Icon,
  onClick,
  disabled = false,
  danger = false,
  children,
}: {
  icon: LucideIcon
  onClick: () => void
  disabled?: boolean
  danger?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center gap-2 py-3.5 text-sm font-semibold transition hover:opacity-80 disabled:opacity-60 ${
        danger ? 'text-danger' : 'text-ink'
      }`}
    >
      <Icon size={16} strokeWidth={2.25} />
      {children}
    </button>
  )
}
