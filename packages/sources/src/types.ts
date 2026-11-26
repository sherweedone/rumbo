import type { OfferInput } from '@rumbo/db/shared'

export type SearchQuery = { keywords: string[]; countries: string[]; maxAgeDays?: number }

export type SourceContext = { fetch: typeof fetch; boards: string[]; now: Date; minGapMs?: number }

export interface JobSource {
  id: string
  label: string
  needsBoards: boolean
  fetchJobs(query: SearchQuery, ctx: SourceContext): Promise<OfferInput[]>
}
