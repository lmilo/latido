import { Activity } from 'lucide-react'

export function Logo({ withWordmark = true }: { withWordmark?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-brand to-brand-strong text-on-brand shadow-soft">
        <Activity size={20} strokeWidth={2.5} />
      </span>
      {withWordmark && (
        <span className="display text-xl font-semibold text-ink">Latido</span>
      )}
    </div>
  )
}
