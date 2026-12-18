import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Plan } from './types'

/** Prefijo bajo ['profile']: al cambiar el perfil también se refresca el plan. */
export const planKey = (date: string) => ['profile', 'plan', date] as const

export async function getPlan(date: string): Promise<Plan> {
  const { data } = await api.get<Plan>('/profile/plan/', { params: { date } })
  return data
}

export function usePlan(date: string, enabled = true) {
  return useQuery({ queryKey: planKey(date), queryFn: () => getPlan(date), enabled })
}
