import type { OfferInput } from '@rumbo/db/shared'

const filled = (value: unknown): boolean => typeof value === 'string' && value.trim() !== ''

// Los datos vienen de APIs de terceros: se exige lo mínimo antes de guardarlos o mostrarlos.
export function isUsableOffer(job: OfferInput): boolean {
  if (!filled(job.externalId) || !filled(job.title) || !filled(job.company)) return false
  try {
    const url = new URL(job.url)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}
