import type { OfferInput } from '@rumbo/db/shared'
import { fetchBoards } from './boards'
import { matchesKeywords } from './keywords'
import type { JobSource } from './types'

type Posting = {
  id: string
  text: string
  hostedUrl: string
  applyUrl?: string
  createdAt?: number
  categories?: { location?: string }
  workplaceType?: string
  descriptionPlain?: string
  country?: string
}

const MODES: Record<string, OfferInput['mode']> = { remote: 'remoto', hybrid: 'hibrido', 'on-site': 'presencial' }

function toOffer(p: Posting, token: string): OfferInput {
  const mode = p.workplaceType ? MODES[p.workplaceType] : undefined
  return {
    source: 'lever',
    externalId: p.id,
    url: p.hostedUrl,
    ...(p.applyUrl && { applyUrl: p.applyUrl }),
    company: token,
    title: p.text,
    description: p.descriptionPlain ?? '',
    ...(p.categories?.location && { location: p.categories.location }),
    ...(p.country && { country: p.country }),
    ...(mode && { mode }),
    ...(typeof p.createdAt === 'number' && { postedAt: new Date(p.createdAt).toISOString() })
  }
}

export const lever: JobSource = {
  id: 'lever',
  label: 'Lever',
  needsBoards: true,
  async fetchJobs(query, ctx) {
    const offers = await fetchBoards(ctx, async (token, http) => {
      const rows = await http.getJson<Posting[]>(`https://api.lever.co/v0/postings/${encodeURIComponent(token)}?mode=json`)
      return rows.map((p) => toOffer(p, token))
    })
    return offers.filter((o) => matchesKeywords(`${o.title} ${o.description}`, query.keywords))
  }
}
