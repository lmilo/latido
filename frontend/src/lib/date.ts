/** Fecha local en formato YYYY-MM-DD (no UTC, para no cruzar el día). */
export function todayLocal(): string {
  return new Date().toLocaleDateString('en-CA')
}
