import { api } from '@/lib/api'
import type { Food } from './types'

export interface PhotoSuggestion {
  name: string
  grams: number
  grams_low: number
  grams_high: number
  candidates: Food[]
  kcal_low: number | null
  kcal_high: number | null
}

export interface PhotoResult {
  provider: string
  items: PhotoSuggestion[]
}

export async function analyzePhoto(photo: Blob): Promise<PhotoResult> {
  const form = new FormData()
  form.append('photo', photo, 'plato.jpg')
  // El modelo tarda unos segundos; el servidor corta a los 25.
  const { data } = await api.post<PhotoResult>('/meals/photo/', form, { timeout: 35_000 })
  return data
}

export const kcalOf = (food: Food, grams: number) => (Number(food.energy_kcal_100g) * grams) / 100
