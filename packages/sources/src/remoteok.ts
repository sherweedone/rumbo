import type { OfferInput } from '@rumbo/db/shared'
import { htmlToText } from './html'
import { createHttp } from './http'
import { matchesKeywords } from './keywords'
import type { JobSource } from './types'
import { expectList, mapValid } from './validate'

type Raw = {
  id?: string | number
  slug?: string
  date?: string
  company?: string
  position?: string
  tags?: string[]
  description?: string
  location?: string
  salary_min?: number
  salary_max?: number
  url?: string
  apply_url?: string
  legal?: string
}

function toOffer(job: Raw): OfferInput | null {
  if (!job.position && !job.company) return null
  const tags = job.tags ?? []
  const body = htmlToText(job.description ?? '')
  const salaryMin = job.salary_min && job.salary_min > 0 ? job.salary_min : undefined
  const salaryMax = job.salary_max && job.salary_max > 0 ? job.salary_max : undefined
  return {
    source: 'remoteok',
    externalId: String(job.id ?? job.slug),
    url: job.url ?? `https://remoteok.com/remote-jobs/${job.slug}`,
    ...(job.apply_url && { applyUrl: job.apply_url }),
    company: job.company || 'Empresa sin nombre',
    title: job.position ?? 'Sin título',
    description: tags.length > 0 ? `${body}\n\nEtiquetas: ${tags.join(', ')}`.trim() : body,
    ...(job.location && { location: job.location }),
    mode: 'remoto',
    ...(salaryMin !== undefined && { salaryMin }),
    ...(salaryMax !== undefined && { salaryMax }),
    ...(salaryMin !== undefined || salaryMax !== undefined ? { currency: 'USD', salaryPeriod: 'year' as const } : {}),
    ...(job.date && !Number.isNaN(Date.parse(job.date)) && { postedAt: new Date(job.date).toISOString() }),
    attribution: 'Remote OK'
  }
}

export const remoteok: JobSource = {
  id: 'remoteok',
  label: 'Remote OK',
  needsBoards: false,
  async fetchJobs(query, ctx) {
    const http = createHttp(ctx.fetch, { minGapMs: ctx.minGapMs })
    const rows = expectList<Raw>(await http.getJson<unknown>('https://remoteok.com/api'), 'Remote OK')
    return mapValid(
      rows.filter((row) => !row.legal && matchesKeywords(`${row.position ?? ''} ${(row.tags ?? []).join(' ')}`, query.keywords)),
      toOffer
    )
  }
}
