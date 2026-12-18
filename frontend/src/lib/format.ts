const kcalFmt = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })
const oneDecimal = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })
const longDate = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })

export const formatKcal = (n: number) => kcalFmt.format(Math.round(n))
export const formatDecimal = (n: number) => oneDecimal.format(n)

/** 'AAAA-MM-DD' como fecha local (sin el corrimiento de zona de `new Date(iso)`). */
export function formatLongDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return longDate.format(new Date(y, m - 1, d))
}
