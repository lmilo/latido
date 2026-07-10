import { Coffee, Cookie, type LucideIcon, Moon, Sun } from 'lucide-react'
import type { MealType } from './types'

interface MealTypeMeta {
  value: MealType
  label: string
  icon: LucideIcon
}

export const MEAL_TYPES: MealTypeMeta[] = [
  { value: 'desayuno', label: 'Desayuno', icon: Coffee },
  { value: 'almuerzo', label: 'Almuerzo', icon: Sun },
  { value: 'cena', label: 'Cena', icon: Moon },
  { value: 'snack', label: 'Snack', icon: Cookie },
]

export const MEAL_TYPE_LABEL: Record<MealType, string> = {
  desayuno: 'Desayuno',
  almuerzo: 'Almuerzo',
  cena: 'Cena',
  snack: 'Snack',
}

/** Sugerencia de tipo de comida según la hora local. */
export function defaultMealType(): MealType {
  const h = new Date().getHours()
  if (h < 11) return 'desayuno'
  if (h < 16) return 'almuerzo'
  if (h < 21) return 'cena'
  return 'snack'
}
