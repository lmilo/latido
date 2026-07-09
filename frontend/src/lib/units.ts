import type { WeightUnit } from '@/features/profile/types'

const LB_PER_KG = 2.2046226218

export function kgToLb(kg: number): number {
  return kg * LB_PER_KG
}

export function lbToKg(lb: number): number {
  return lb / LB_PER_KG
}

/** Convierte un peso guardado en kg al valor mostrado en la unidad elegida. */
export function fromKg(kg: number, unit: WeightUnit): number {
  return unit === 'lb' ? kgToLb(kg) : kg
}

/** Convierte un valor introducido en la unidad elegida a kg (canónico). */
export function toKg(value: number, unit: WeightUnit): number {
  return unit === 'lb' ? lbToKg(value) : value
}

/** Peso formateado (1 decimal) con su unidad, a partir de kg. */
export function formatWeight(kg: number, unit: WeightUnit): string {
  const v = fromKg(kg, unit)
  const rounded = Math.round(v * 10) / 10
  return `${rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1)} ${unit}`
}

/** Rango de validación de peso por unidad. */
export function weightRange(unit: WeightUnit): { min: number; max: number } {
  return unit === 'lb' ? { min: 66, max: 880 } : { min: 30, max: 400 }
}
