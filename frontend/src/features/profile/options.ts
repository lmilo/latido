import {
  Armchair,
  Bike,
  Dumbbell,
  Feather,
  Flame,
  Footprints,
  Gauge,
  type LucideIcon,
  Mars,
  Sprout,
  Venus,
  Zap,
} from 'lucide-react'
import type { ActivityLevel, Goal, Sex } from './types'

interface Option<T> {
  value: T
  label: string
  description?: string
  icon: LucideIcon
}

export const GOAL_OPTIONS: Option<Goal>[] = [
  {
    value: 'lose',
    label: 'Bajar de peso',
    description: 'Perder grasa con un déficit sostenible',
    icon: Flame,
  },
  {
    value: 'maintain',
    label: 'Mantener hábitos',
    description: 'Cuidar mi salud sin obsesionarme con las calorías',
    icon: Sprout,
  },
]

export const SEX_OPTIONS: Option<Sex>[] = [
  { value: 'M', label: 'Hombre', icon: Mars },
  { value: 'F', label: 'Mujer', icon: Venus },
]

export const ACTIVITY_OPTIONS: Option<ActivityLevel>[] = [
  { value: 'sedentary', label: 'Sedentario', description: 'Poco o nada de ejercicio', icon: Armchair },
  { value: 'light', label: 'Ligero', description: 'Ejercicio 1-3 días por semana', icon: Footprints },
  { value: 'moderate', label: 'Moderado', description: 'Ejercicio 3-5 días por semana', icon: Bike },
  { value: 'active', label: 'Activo', description: 'Ejercicio 6-7 días por semana', icon: Dumbbell },
  {
    value: 'very_active',
    label: 'Muy activo',
    description: 'Trabajo físico + ejercicio',
    icon: Flame,
  },
]

export const PACE_OPTIONS: Option<string>[] = [
  { value: '0.25', label: 'Suave', description: '0,25 kg por semana', icon: Feather },
  { value: '0.5', label: 'Recomendado', description: '0,5 kg por semana', icon: Gauge },
  { value: '0.75', label: 'Agresivo', description: '0,75 kg por semana', icon: Zap },
]

export const GOAL_LABEL: Record<Goal, string> = {
  lose: 'Bajar de peso',
  maintain: 'Mantener hábitos',
}
