import type { ActivityLevel, Goal, Sex } from './types'

interface Option<T> {
  value: T
  label: string
  description?: string
  emoji?: string
}

export const GOAL_OPTIONS: Option<Goal>[] = [
  {
    value: 'lose',
    label: 'Bajar de peso',
    description: 'Perder grasa con un déficit sostenible',
    emoji: '🔥',
  },
  {
    value: 'maintain',
    label: 'Mantener hábitos',
    description: 'Cuidar mi salud sin obsesionarme con las calorías',
    emoji: '🌱',
  },
]

export const SEX_OPTIONS: Option<Sex>[] = [
  { value: 'M', label: 'Hombre', emoji: '♂️' },
  { value: 'F', label: 'Mujer', emoji: '♀️' },
]

export const ACTIVITY_OPTIONS: Option<ActivityLevel>[] = [
  { value: 'sedentary', label: 'Sedentario', description: 'Poco o nada de ejercicio' },
  { value: 'light', label: 'Ligero', description: 'Ejercicio 1-3 días por semana' },
  { value: 'moderate', label: 'Moderado', description: 'Ejercicio 3-5 días por semana' },
  { value: 'active', label: 'Activo', description: 'Ejercicio 6-7 días por semana' },
  {
    value: 'very_active',
    label: 'Muy activo',
    description: 'Trabajo físico + ejercicio',
  },
]

export const PACE_OPTIONS: Option<string>[] = [
  { value: '0.25', label: 'Suave', description: '0,25 kg por semana' },
  { value: '0.5', label: 'Recomendado', description: '0,5 kg por semana' },
  { value: '0.75', label: 'Agresivo', description: '0,75 kg por semana' },
]

export const GOAL_LABEL: Record<Goal, string> = {
  lose: 'Bajar de peso',
  maintain: 'Mantener hábitos',
}
