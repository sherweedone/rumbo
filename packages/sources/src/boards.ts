import type { OfferInput } from '@rumbo/db/shared'
import { createHttp, type Http } from './http'
import type { SourceContext } from './types'

export const DEFAULT_BOARDS: Record<'greenhouse' | 'lever' | 'ashby', string[]> = {
  greenhouse: ['stripe'],
  lever: ['palantir'],
  ashby: ['ashby']
}

// Consulta cada empresa por separado. Un tablero caído no oculta a los demás.
// Solo falla si todos los tableros fallan, para que Radar lo reporte.
export async function fetchBoards(
  ctx: SourceContext,
  load: (token: string, http: Http) => Promise<OfferInput[]>
): Promise<OfferInput[]> {
  if (ctx.boards.length === 0) return []
  const http = createHttp(ctx.fetch, { minGapMs: ctx.minGapMs })
  const results = await Promise.allSettled(ctx.boards.map((token) => load(token, http)))
  const ok = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
  if (ok.length === 0) {
    const first = results.find((r): r is PromiseRejectedResult => r.status === 'rejected')
    throw first?.reason instanceof Error ? first.reason : new Error('No se pudo consultar ninguna empresa')
  }
  return ok.flat()
}
