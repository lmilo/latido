import type { MealType } from '@/features/nutrition/types'

export type ExerciseCreditPct = 0 | 50 | 100

export interface MealPlan {
  meal_type: MealType
  share_pct: number
  count: number
  kcal_low: number
  kcal_high: number
}

export interface Projection {
  kg_to_go: number
  weeks: number | null
  eta: string | null
  first_week_loss_kg: number
  limited_by_floor: boolean
  status: 'ok' | 'sin_ritmo' | 'sin_deficit' | 'muy_lejos'
}

export interface Plan {
  date: string
  target_kcal: number
  range: { low: number; high: number }
  exercise: { kcal_logged: number; credit_pct: ExerciseCreditPct; credit_kcal: number }
  target_with_exercise: number
  meals: MealPlan[]
  projection: Projection | null
  week: {
    start: string
    end: string
    days_logged: number
    avg_kcal: number | null
    weight_change_kg: number | null
    weight_from: string | null
    weight_to: string | null
    expected_change_kg: number
  }
}
