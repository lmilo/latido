import { Link } from 'react-router-dom'

export function ConsentCheckbox({
  checked,
  onChange,
}: {
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface-2/40 p-3 text-sm text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-5 w-5 shrink-0 accent-brand-strong"
      />
      <span>
        Autorizo a Latido a tratar mis datos de salud (peso, estatura, comidas, ejercicio) para
        calcular mis cifras, según la{' '}
        <Link
          to="/privacidad"
          target="_blank"
          rel="noopener"
          className="font-semibold text-brand-strong underline underline-offset-2"
        >
          política de privacidad
        </Link>
        .
      </span>
    </label>
  )
}
