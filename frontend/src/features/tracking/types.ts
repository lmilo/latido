export interface WeightLog {
  id: number
  date: string
  weight_kg: string
  created_at: string
}

export interface WaterLog {
  id: number
  date: string
  amount_ml: number
  created_at: string
}

export type ActivityType =
  | 'caminar'
  | 'correr'
  | 'ciclismo'
  | 'natacion'
  | 'pesas'
  | 'futbol'
  | 'baile'
  | 'yoga'
  | 'hiit'
  | 'otro'

export interface ExerciseEntry {
  id: number
  date: string
  activity_type: ActivityType
  duration_min: number
  calories_kcal: number
  created_at: string
}
