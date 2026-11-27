import type { OfferInput } from '@rumbo/db/shared'

const MONTHS = 12

// El mínimo del usuario es anual. Los salarios mensuales se pasan a anual antes de compararlos.
export function annualAmount(amount: number, period: OfferInput['salaryPeriod']): number {
  return period === 'month' ? amount * MONTHS : amount
}
