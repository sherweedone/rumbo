import { getBaseCv, getFilters, setOfferScore, upsertOffers, type Db } from '@rumbo/db'
import type { JobSource } from '@rumbo/sources'
import { scoreOffer, type Profile } from './brujula'
import { matchesFilters, toSearchQuery } from './filters'
import { isUsableOffer } from './validate'

export type RadarEvent = { source: string; state: 'start' | 'done' | 'error'; found?: number; kept?: number; error?: string }

export type RadarSummary = {
  perSource: Record<string, { found: number; kept: number; error?: string }>
  inserted: number
}

export type RadarOptions = {
  sources: JobSource[]
  boards: Record<string, string[]>
  fetch?: typeof fetch
  now?: Date
  onProgress?: (event: RadarEvent) => void
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e))

// Consulta todas las fuentes a la vez. Una fuente caída se informa y no detiene a las demás.
export async function runRadar(db: Db, opts: RadarOptions): Promise<RadarSummary> {
  const filters = getFilters(db)
  const cv = getBaseCv(db)
  const profile: Profile = { facts: cv?.facts.filter((f) => f.enabled).map((f) => f.text) ?? [], filters }
  const query = toSearchQuery(filters)
  const now = opts.now ?? new Date()
  const fetchImpl = opts.fetch ?? fetch
  const perSource: RadarSummary['perSource'] = {}
  let inserted = 0

  await Promise.all(
    opts.sources.map(async (source) => {
      opts.onProgress?.({ source: source.id, state: 'start' })
      try {
        const jobs = await source.fetchJobs(query, { fetch: fetchImpl, boards: opts.boards[source.id] ?? [], now })
        const kept = jobs.filter((job) => isUsableOffer(job) && matchesFilters(job, filters, now).ok)
        const { inserted: fresh } = upsertOffers(db, kept, now)
        for (const offer of fresh) {
          const { score, reasons } = scoreOffer(offer, profile, now)
          setOfferScore(db, offer.id, score, reasons)
        }
        inserted += fresh.length
        perSource[source.id] = { found: jobs.length, kept: kept.length }
        opts.onProgress?.({ source: source.id, state: 'done', found: jobs.length, kept: kept.length })
      } catch (e) {
        perSource[source.id] = { found: 0, kept: 0, error: messageOf(e) }
        opts.onProgress?.({ source: source.id, state: 'error', error: messageOf(e) })
      }
    })
  )
  return { perSource, inserted }
}
