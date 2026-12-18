import {
  Armchair,
  Beef,
  Bike,
  Carrot,
  CircleSlash,
  Dumbbell,
  Feather,
  Fish,
  Flame,
  Footprints,
  Gauge,
  type LucideIcon,
  Mars,
  Moon,
  Sprout,
  Utensils,
  Venus,
  Watch,
  Zap,
} from 'lucide-react'
import type { ActivityLevel, Diet, Goal, Sex } from './types'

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
  { value: 'sedentary', label: 'Sedentario', description: 'Sentado casi todo el día', icon: Armchair },
  { value: 'light', label: 'Ligero', description: 'Sentado, pero caminas a ratos', icon: Footprints },
  { value: 'moderate', label: 'Moderado', description: 'De pie o caminando buena parte del día', icon: Bike },
  { value: 'active', label: 'Activo', description: 'Trabajo físico: cargar, construir, repartir', icon: Dumbbell },
  { value: 'very_active', label: 'Muy activo', description: 'Trabajo físico pesado todo el día', icon: Flame },
]

export const PACE_OPTIONS: Option<string>[] = [
  { value: '0.25', label: 'Suave', description: '0,25 kg por semana', icon: Feather },
  { value: '0.5', label: 'Recomendado', description: '0,5 kg por semana', icon: Gauge },
  { value: '0.75', label: 'Agresivo', description: '0,75 kg por semana', icon: Zap },
]

export const DIET_OPTIONS: Option<Diet>[] = [
  { value: 'omnivore', label: 'Como de todo', description: 'Sin restricciones', icon: Beef },
  { value: 'vegetarian', label: 'Vegetariano', description: 'Sin carne ni pescado', icon: Carrot },
  { value: 'vegan', label: 'Vegano', description: 'Sin productos de origen animal', icon: Sprout },
  { value: 'pescetarian', label: 'Pescetariano', description: 'Vegetariano + pescado', icon: Fish },
]

export const MEALS_OPTIONS: Option<string>[] = [
  { value: '3', label: '3 comidas', description: 'Desayuno, almuerzo y cena', icon: Utensils },
  { value: '4', label: '4 comidas', description: 'Con una merienda', icon: Utensils },
  { value: '5', label: '5 comidas', description: 'Porciones más pequeñas y frecuentes', icon: Utensils },
]

export const SLEEP_OPTIONS: Option<string>[] = [
  { value: '6', label: '~6 horas', icon: Moon },
  { value: '7', label: '~7 horas', icon: Moon },
  { value: '8', label: '~8 horas', description: 'Lo recomendado para adultos', icon: Moon },
  { value: '9', label: '~9 horas', icon: Moon },
]

export const SLEEP_TRACKER_OPTIONS: Option<boolean>[] = [
  { value: true, label: 'Sí, tengo uno', description: 'Reloj o pulsera que mide mi sueño', icon: Watch },
  { value: false, label: 'No por ahora', icon: CircleSlash },
]

export const GOAL_LABEL: Record<Goal, string> = {
  lose: 'Bajar de peso',
  maintain: 'Mantener hábitos',
}

export const DIET_LABEL: Record<Diet, string> = {
  omnivore: 'Como de todo',
  vegetarian: 'Vegetariano',
  vegan: 'Vegano',
  pescetarian: 'Pescetariano',
}
