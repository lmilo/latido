import type { WeightUnit } from '@/features/profile/types'
import { fromKg } from '@/lib/units'

interface Point {
  date: string
  kg: number
}

function shortDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
  })
}

export function WeightChart({
  points,
  targetKg,
  unit,
}: {
  points: Point[]
  targetKg: number | null
  unit: WeightUnit
}) {
  if (points.length === 0) return null

  const W = 320
  const H = 170
  const padL = 30
  const padR = 12
  const padT = 14
  const padB = 22

  const vals = points.map((p) => fromKg(p.kg, unit))
  const target = targetKg != null ? fromKg(targetKg, unit) : null
  const all = target != null ? [...vals, target] : vals

  let min = Math.min(...all)
  let max = Math.max(...all)
  const range = max - min || 2
  min -= range * 0.18
  max += range * 0.18

  const x = (i: number) =>
    points.length === 1
      ? padL + (W - padL - padR) / 2
      : padL + (i / (points.length - 1)) * (W - padL - padR)
  const y = (v: number) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB)

  const line = vals.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(v)}`).join(' ')
  const area = `${line} L${x(vals.length - 1)},${H - padB} L${x(0)},${H - padB} Z`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Tendencia de peso">
      {/* etiquetas del eje Y (máx y mín) */}
      <text x={4} y={padT + 4} className="fill-muted" fontSize="8">
        {Math.round(max)}
      </text>
      <text x={4} y={H - padB} className="fill-muted" fontSize="8">
        {Math.round(min)}
      </text>

      {/* línea de meta */}
      {target != null && target > min && target < max && (
        <>
          <line
            x1={padL}
            x2={W - padR}
            y1={y(target)}
            y2={y(target)}
            className="stroke-brand/40"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
          <text x={W - padR} y={y(target) - 3} textAnchor="end" className="fill-brand" fontSize="8">
            meta {Math.round(target)}
          </text>
        </>
      )}

      {points.length > 1 && <path d={area} className="fill-brand/10" />}
      {points.length > 1 && (
        <path
          d={line}
          className="stroke-brand"
          strokeWidth={2.5}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}

      {vals.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r={3} className="fill-surface stroke-brand" strokeWidth={2} />
      ))}

      {/* fechas: primera y última */}
      <text x={x(0)} y={H - 6} textAnchor="start" className="fill-muted" fontSize="8">
        {shortDate(points[0].date)}
      </text>
      {points.length > 1 && (
        <text x={x(points.length - 1)} y={H - 6} textAnchor="end" className="fill-muted" fontSize="8">
          {shortDate(points[points.length - 1].date)}
        </text>
      )}
    </svg>
  )
}
