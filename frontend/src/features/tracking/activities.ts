import {
  Bike,
  Dumbbell,
  Flame,
  Flower2,
  Footprints,
  type LucideIcon,
  MoreHorizontal,
  Music,
  PersonStanding,
  Volleyball,
  Waves,
} from 'lucide-react'
import type { ActivityType } from './types'

interface ActivityMeta {
  value: ActivityType
  label: string
  icon: LucideIcon
  met: number // espejo del backend, solo para el preview en vivo de kcal
}

export const ACTIVITIES: ActivityMeta[] = [
  { value: 'caminar', label: 'Caminar', icon: Footprints, met: 3.5 },
  { value: 'correr', label: 'Correr', icon: PersonStanding, met: 9.8 },
  { value: 'ciclismo', label: 'Ciclismo', icon: Bike, met: 7.5 },
  { value: 'natacion', label: 'Natación', icon: Waves, met: 8.0 },
  { value: 'pesas', label: 'Pesas', icon: Dumbbell, met: 5.0 },
  { value: 'futbol', label: 'Fútbol', icon: Volleyball, met: 7.0 },
  { value: 'baile', label: 'Baile', icon: Music, met: 5.0 },
  { value: 'yoga', label: 'Yoga', icon: Flower2, met: 3.0 },
  { value: 'hiit', label: 'HIIT', icon: Flame, met: 8.0 },
  { value: 'otro', label: 'Otro', icon: MoreHorizontal, met: 4.0 },
]

export const ACTIVITY_LABEL = Object.fromEntries(
  ACTIVITIES.map((a) => [a.value, a.label]),
) as Record<ActivityType, string>

export const ACTIVITY_ICON = Object.fromEntries(
  ACTIVITIES.map((a) => [a.value, a.icon]),
) as Record<ActivityType, LucideIcon>

export function estimateKcal(met: number, weightKg: number, durationMin: number): number {
  return Math.round(met * weightKg * (durationMin / 60))
}
