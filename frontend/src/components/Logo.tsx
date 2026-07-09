import { Sprout } from 'lucide-react'

export function Logo({ withWordmark = true }: { withWordmark?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-brand to-brand-strong text-on-brand shadow-soft">
        <Sprout size={20} strokeWidth={2.25} />
      </span>
      {withWordmark && (
        <span className="display text-xl font-semibold text-ink">Saludable</span>
      )}
    </div>
  )
}
