import type { OfferInput } from '@rumbo/db/shared'

// Las APIs externas pueden devolver un objeto de error en vez de una lista (por ejemplo al limitar peticiones).
export function expectList<T>(value: unknown, siteLabel: string): T[] {
  if (!Array.isArray(value)) throw new Error(`Respuesta inesperada de ${siteLabel}`)
  return value as T[]
}

// Una oferta mal formada se descarta sin tumbar a las demás de la misma fuente.
export function mapValid<T>(items: readonly T[], map: (item: T) => OfferInput | null): OfferInput[] {
  const out: OfferInput[] = []
  for (const item of items) {
    try {
      const offer = map(item)
      if (offer) out.push(offer)
    } catch {
      // Se ignora: un elemento roto no debe perder el resto.
    }
  }
  return out
}
