export type MealType = 'desayuno' | 'almuerzo' | 'cena' | 'snack'
export type FoodSource = 'off' | 'local'

export interface Food {
  id: number
  name: string
  brand: string
  source: FoodSource
  energy_kcal_100g: string
  protein_100g: string
  carbs_100g: string
  fat_100g: string
  serving_g: number | null
  is_curated: boolean
}

export interface MealEntry {
  id: number
  date: string
  meal_type: MealType
  food: Food
  quantity_g: string
  kcal: string
  protein_g: string
  carbs_g: string
  fat_g: string
  created_at: string
}

export interface CreateMealPayload {
  date: string
  meal_type: MealType
  food_id: number
  quantity_g: string
}
