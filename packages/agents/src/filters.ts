import type { Filters, OfferInput } from '@rumbo/db/shared'
import type { SearchQuery } from '@rumbo/sources'
import { annualAmount } from './salary'
import { normalize } from './text'

const DAY_MS = 86_400_000

export type FilterResult = { ok: true } | { ok: false; reason: string }

const drop = (reason: string): FilterResult => ({ ok: false, reason })

// Un dato desconocido nunca descarta una oferta: es mejor mostrar de más que perder una buena.
export function matchesFilters(job: OfferInput, filters: Filters, now: Date = new Date()): FilterResult {
  if (filters.maxAgeDays !== undefined && job.postedAt) {
    const age = (now.getTime() - Date.parse(job.postedAt)) / DAY_MS
    if (Number.isFinite(age) && age > filters.maxAgeDays) return drop(`Publicada hace más de ${filters.maxAgeDays} días`)
  }
  if (filters.countries.length > 0 && job.country) {
    const wanted = filters.countries.map(normalize)
    if (!wanted.includes(normalize(job.country))) return drop(`País fuera de tu lista: ${job.country}`)
  }
  if (filters.modes.length > 0 && job.mode && !filters.modes.includes(job.mode)) {
    return drop(`Modalidad que no buscas: ${job.mode}`)
  }
  if (filters.minSalary !== undefined && job.salaryMax !== undefined && annualAmount(job.salaryMax, job.salaryPeriod) < filters.minSalary) {
    return drop('Salario por debajo de tu mínimo')
  }
  const hay = normalize(`${job.title} ${job.description}`)
  const banned = filters.exclude.find((word) => word.trim() !== '' && hay.includes(normalize(word.trim())))
  if (banned) return drop(`Contiene "${banned}", que excluiste`)
  if (filters.blockedCompanies.some((c) => normalize(c.trim()) === normalize(job.company.trim()))) {
    return drop('Empresa bloqueada')
  }
  return { ok: true }
}

export function toSearchQuery(filters: Filters): SearchQuery {
  return {
    keywords: filters.include,
    countries: filters.countries,
    ...(filters.maxAgeDays !== undefined && { maxAgeDays: filters.maxAgeDays })
  }
}
