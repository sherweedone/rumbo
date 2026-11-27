import type { OfferInput } from '@rumbo/db/shared'
import { fetchBoards } from './boards'
import { htmlToText } from './html'
import { matchesKeywords } from './keywords'
import type { JobSource } from './types'
import { expectList, mapValid } from './validate'

type Job = {
  id: number | string
  title: string
  absolute_url: string
  location?: { name?: string }
  first_published?: string
  updated_at?: string
  company_name?: string
  content?: string
}

function toOffer(job: Job, token: string): OfferInput | null {
  if (job.id == null || !job.title || !job.absolute_url) return null
  const location = job.location?.name
  const postedAt = job.first_published ?? job.updated_at
  return {
    source: 'greenhouse',
    externalId: String(job.id),
    url: job.absolute_url,
    company: job.company_name ?? token,
    title: job.title,
    description: htmlToText(job.content ?? ''),
    ...(location && { location }),
    ...(location && /remote|remoto/i.test(location) && { mode: 'remoto' as const }),
    ...(postedAt && !Number.isNaN(Date.parse(postedAt)) && { postedAt: new Date(postedAt).toISOString() })
  }
}

export const greenhouse: JobSource = {
  id: 'greenhouse',
  label: 'Greenhouse',
  needsBoards: true,
  async fetchJobs(query, ctx) {
    const offers = await fetchBoards(ctx, async (token, http) => {
      const body = await http.getJson<{ jobs?: Job[] }>(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(token)}/jobs?content=true`)
      return mapValid(expectList<Job>(body.jobs ?? [], 'Greenhouse'), (j) => toOffer(j, token))
    })
    return offers.filter((o) => matchesKeywords(`${o.title} ${o.description}`, query.keywords))
  }
}
