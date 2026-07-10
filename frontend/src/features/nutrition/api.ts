import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { CreateMealPayload, Food, MealEntry } from './types'

/** Fecha local en formato YYYY-MM-DD (no UTC, para no cruzar el día). */
export function todayLocal(): string {
  return new Date().toLocaleDateString('en-CA')
}

export async function searchFoods(q: string, includeOff = false): Promise<Food[]> {
  const { data } = await api.get<Food[]>('/foods/search/', {
    params: { q, ...(includeOff ? { off: 1 } : {}) },
    // OFF puede tardar/caerse: cortamos a 9s y caemos de vuelta a lo local.
    ...(includeOff ? { timeout: 9000 } : {}),
  })
  return data
}

export async function listMeals(date: string): Promise<MealEntry[]> {
  const { data } = await api.get<MealEntry[]>('/meals/', { params: { date } })
  return data
}

export async function createMeal(payload: CreateMealPayload): Promise<MealEntry> {
  const { data } = await api.post<MealEntry>('/meals/', payload)
  return data
}

export async function deleteMeal(id: number): Promise<void> {
  await api.delete(`/meals/${id}/`)
}

/** Búsqueda en dos fases: local (instantánea) + Open Food Facts (más lento,
 * se agrega cuando llega). Nunca bloquea la UI esperando a OFF. */
export function useFoodSearch(q: string) {
  const enabled = q.trim().length >= 2
  const local = useQuery({
    queryKey: ['foods', q, 'local'],
    queryFn: () => searchFoods(q, false),
    enabled,
    staleTime: 60_000,
  })
  const off = useQuery({
    queryKey: ['foods', q, 'off'],
    queryFn: () => searchFoods(q, true),
    enabled,
    staleTime: 300_000,
    retry: false, // si OFF falla/tarda, nos quedamos con lo local
  })
  // OFF devuelve local + off (superset), así que preferimos su resultado
  // cuando llega; mientras tanto mostramos lo local al instante.
  const foods = off.data ?? local.data ?? []
  return {
    foods,
    isLoading: local.isLoading,
    isFetchingOff: off.isFetching,
  }
}

export function useMeals(date: string) {
  return useQuery({ queryKey: ['meals', date], queryFn: () => listMeals(date) })
}
