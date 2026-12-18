/** Rangos de los datos de salud. Espejo de backend/profiles/limits.py: el
 * servidor manda, el cliente solo evita enviar lo que se va a rechazar. */
export const LIMITS = {
  heightCm: { min: 100, max: 250 },
  ageYears: { min: 18, max: 100 },
  waterGoalL: { min: 0.5, max: 8 },
  mealGrams: { min: 1, max: 5000 },
} as const
