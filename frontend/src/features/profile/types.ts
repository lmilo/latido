import type { ExerciseCreditPct } from '@/features/plan/types'

export type Sex = 'M' | 'F'
export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active'
export type Goal = 'lose' | 'maintain'
export type BmiCategory = 'bajo_peso' | 'normal' | 'sobrepeso' | 'obesidad'
export type WeightUnit = 'kg' | 'lb'
export type Diet = 'omnivore' | 'vegetarian' | 'vegan' | 'pescetarian'

export interface Macros {
  protein_g: number
  carbs_g: number
  fat_g: number
}

export interface Metrics {
  bmi: number
  bmi_category: BmiCategory
  bmr: number
  tdee: number
  daily_calorie_target: number
  macros: Macros
  suggested_water_ml: number
}

export interface Profile {
  sex: Sex | ''
  birth_date: string | null
  height_cm: number | null
  current_weight_kg: string | null
  target_weight_kg: string | null
  activity_level: ActivityLevel | ''
  goal: Goal | ''
  weekly_pace_kg: string
  weight_unit: WeightUnit
  water_goal_ml: number | null
  diet: Diet | ''
  meals_per_day: number | null
  sleep_goal_hours: string | null
  has_sleep_tracker: boolean | null
  exercise_credit_pct: ExerciseCreditPct
  age: number | null
  is_complete: boolean
  metrics: Metrics | null
  updated_at: string | null
}

export interface ProfileDraft {
  sex?: Sex
  birth_date?: string
  height_cm?: number
  current_weight_kg?: string
  target_weight_kg?: string
  activity_level?: ActivityLevel
  goal?: Goal
  weekly_pace_kg?: string
  weight_unit?: WeightUnit
  // Los opcionales aceptan null / '' para poder limpiarlos desde ajustes.
  water_goal_ml?: number | null
  diet?: Diet | ''
  meals_per_day?: number | null
  sleep_goal_hours?: string | null
  has_sleep_tracker?: boolean | null
  exercise_credit_pct?: ExerciseCreditPct
}
