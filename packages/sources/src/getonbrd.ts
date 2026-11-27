import type { OfferInput } from '@rumbo/db/shared'
import { htmlToText } from './html'
import { createHttp } from './http'
import type { JobSource } from './types'
import { expectList, mapValid } from './validate'

const BASE = 'https://www.getonbrd.com/api/v0/search/jobs'
const PER_PAGE = 50
const MAX_PAGES = 3

type Attributes = {
  title: string
  description?: string
  functions?: string
  desirable?: string
  remote?: boolean
  remote_modality?: string
  countries?: string[]
  min_salary?: number | null
  max_salary?: number | null
  published_at?: number
  company?: { data?: { attributes?: { name?: string } } }
}
type Job = { id: string; attributes: Attributes; links?: { public_url?: string } }
type Page = { data?: Job[]; meta?: { total_pages?: number } }

function modeOf(a: Attributes): OfferInput['mode'] {
  if (a.remote === true) return 'remoto'
  if (a.remote_modality === 'hybrid') return 'hibrido'
  if (a.remote === false) return 'presencial'
  return undefined
}

function toOffer(job: Job): OfferInput | null {
  const a = job.attributes
  if (!job.id || !a?.title) return null
  const country = a.countries?.find((c) => c.toLowerCase() !== 'remote')
  const description = [a.description, a.functions, a.desirable]
    .filter((part): part is string => Boolean(part))
    .map(htmlToText)
    .join('\n\n')
  return {
    source: 'getonbrd',
    externalId: job.id,
    url: job.links?.public_url ?? `https://www.getonbrd.com/jobs/${job.id}`,
    company: a.company?.data?.attributes?.name ?? 'Empresa sin nombre',
    title: a.title,
    description,
    ...(a.countries?.length && { location: a.countries.join(', ') }),
    ...(country && { country }),
    ...(modeOf(a) && { mode: modeOf(a) }),
    ...(typeof a.min_salary === 'number' && { salaryMin: a.min_salary }),
    ...(typeof a.max_salary === 'number' && { salaryMax: a.max_salary }),
    ...(typeof a.min_salary === 'number' || typeof a.max_salary === 'number' ? { currency: 'USD', salaryPeriod: 'month' as const } : {}),
    ...(typeof a.published_at === 'number' && { postedAt: new Date(a.published_at * 1000).toISOString() })
  }
}

export const getonbrd: JobSource = {
  id: 'getonbrd',
  label: 'GetOnBrd',
  needsBoards: false,
  async fetchJobs(query, ctx) {
    const http = createHttp(ctx.fetch, { minGapMs: ctx.minGapMs })
    const seen = new Map<string, OfferInput>()
    const keywords = query.keywords.length > 0 ? query.keywords : ['']
    for (const keyword of keywords) {
      for (let page = 1; page <= MAX_PAGES; page++) {
        const params = new URLSearchParams({ per_page: String(PER_PAGE), page: String(page) })
        if (keyword) params.set('query', keyword)
        params.append('expand[]', 'company')
        const body = await http.getJson<Page>(`${BASE}?${params.toString()}`)
        const rows = expectList<Job>(body.data ?? [], 'GetOnBrd')
        for (const offer of mapValid(rows, toOffer)) if (!seen.has(offer.externalId)) seen.set(offer.externalId, offer)
        if (rows.length === 0 || page >= (body.meta?.total_pages ?? 1)) break
      }
    }
    return [...seen.values()]
  }
}
