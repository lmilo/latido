import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { ActivityType, ExerciseEntry, WaterLog, WeightLog } from './types'

// --- Peso ---
export async function listWeights(): Promise<WeightLog[]> {
  const { data } = await api.get<WeightLog[]>('/weights/')
  return data
}
export async function createWeight(payload: { date: string; weight_kg: string }): Promise<WeightLog> {
  const { data } = await api.post<WeightLog>('/weights/', payload)
  return data
}
export async function deleteWeight(id: number): Promise<void> {
  await api.delete(`/weights/${id}/`)
}
export function useWeights() {
  return useQuery({ queryKey: ['weights'], queryFn: listWeights })
}

// --- Ejercicio ---
export async function listExercises(date: string): Promise<ExerciseEntry[]> {
  const { data } = await api.get<ExerciseEntry[]>('/exercises/', { params: { date } })
  return data
}
export async function createExercise(payload: {
  date: string
  activity_type: ActivityType
  duration_min: number
}): Promise<ExerciseEntry> {
  const { data } = await api.post<ExerciseEntry>('/exercises/', payload)
  return data
}
export async function deleteExercise(id: number): Promise<void> {
  await api.delete(`/exercises/${id}/`)
}
export function useExercises(date: string) {
  return useQuery({ queryKey: ['exercises', date], queryFn: () => listExercises(date) })
}

// --- Hidratación ---
export async function listWater(date: string): Promise<WaterLog[]> {
  const { data } = await api.get<WaterLog[]>('/water/', { params: { date } })
  return data
}
export async function addWater(payload: { date: string; amount_ml: number }): Promise<WaterLog> {
  const { data } = await api.post<WaterLog>('/water/', payload)
  return data
}
export async function deleteWater(id: number): Promise<void> {
  await api.delete(`/water/${id}/`)
}
export function useWater(date: string) {
  return useQuery({ queryKey: ['water', date], queryFn: () => listWater(date) })
}
