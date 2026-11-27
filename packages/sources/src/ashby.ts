import type { OfferInput } from '@rumbo/db/shared'
import { fetchBoards } from './boards'
import { matchesKeywords } from './keywords'
import type { JobSource } from './types'
import { expectList, mapValid } from './validate'

type Job = {
  id: string
  title: string
  jobUrl: string
  applyUrl?: string
  location?: string
  isRemote?: boolean
  isListed?: boolean
  workplaceType?: string
  publishedAt?: string
  descriptionPlain?: string
}

const MODES: Record<string, OfferInput['mode']> = { Remote: 'remoto', Hybrid: 'hibrido', OnSite: 'presencial' }

function toOffer(j: Job, token: string): OfferInput | null {
  if (!j.id || !j.title || !j.jobUrl) return null
  const mode = (j.workplaceType ? MODES[j.workplaceType] : undefined) ?? (j.isRemote ? 'remoto' : undefined)
  return {
    source: 'ashby',
    externalId: j.id,
    url: j.jobUrl,
    ...(j.applyUrl && { applyUrl: j.applyUrl }),
    company: token,
    title: j.title,
    description: j.descriptionPlain ?? '',
    ...(j.location && { location: j.location }),
    ...(mode && { mode }),
    ...(j.publishedAt && !Number.isNaN(Date.parse(j.publishedAt)) && { postedAt: new Date(j.publishedAt).toISOString() })
  }
}

export const ashby: JobSource = {
  id: 'ashby',
  label: 'Ashby',
  needsBoards: true,
  async fetchJobs(query, ctx) {
    const offers = await fetchBoards(ctx, async (token, http) => {
      const body = await http.getJson<{ jobs?: Job[] }>(
        `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(token)}?includeCompensation=true`
      )
      return mapValid(
        expectList<Job>(body.jobs ?? [], 'Ashby').filter((j) => j.isListed !== false),
        (j) => toOffer(j, token)
      )
    })
    return offers.filter((o) => matchesKeywords(`${o.title} ${o.description}`, query.keywords))
  }
}
