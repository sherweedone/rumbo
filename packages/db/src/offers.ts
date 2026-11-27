import type { Db } from './db'
import type { Lead } from './leads'
import { DuplicateLeadError, createLead, normalizeUrl, rowToLead } from './leads'
import type { OfferInput } from './shared'

export type OfferStatus = 'new' | 'dismissed' | 'promoted'

export type Offer = OfferInput & {
  id: number
  fetchedAt: string
  score?: number
  reasons: string[]
  status: OfferStatus
  leadId?: number
}

type Row = {
  id: number
  source: string
  external_id: string
  url: string
  apply_url: string | null
  company: string
  title: string
  description: string
  location: string | null
  country: string | null
  mode: OfferInput['mode'] | null
  salary_min: number | null
  salary_max: number | null
  currency: string | null
  salary_period: 'month' | 'year' | null
  posted_at: string | null
  attribution: string | null
  fetched_at: string
  score: number | null
  reasons: string
  status: OfferStatus
  lead_id: number | null
}

function rowToOffer(r: Row): Offer {
  return {
    id: r.id,
    source: r.source,
    externalId: r.external_id,
    url: r.url,
    ...(r.apply_url !== null && { applyUrl: r.apply_url }),
    company: r.company,
    title: r.title,
    description: r.description,
    ...(r.location !== null && { location: r.location }),
    ...(r.country !== null && { country: r.country }),
    ...(r.mode !== null && { mode: r.mode }),
    ...(r.salary_min !== null && { salaryMin: r.salary_min }),
    ...(r.salary_max !== null && { salaryMax: r.salary_max }),
    ...(r.currency !== null && { currency: r.currency }),
    ...(r.salary_period !== null && { salaryPeriod: r.salary_period }),
    ...(r.posted_at !== null && { postedAt: r.posted_at }),
    ...(r.attribution !== null && { attribution: r.attribution }),
    fetchedAt: r.fetched_at,
    ...(r.score !== null && { score: r.score }),
    reasons: JSON.parse(r.reasons) as string[],
    status: r.status,
    ...(r.lead_id !== null && { leadId: r.lead_id })
  }
}

const fields = (j: OfferInput) => [
  j.url, j.applyUrl ?? null, j.company, j.title, j.description, j.location ?? null, j.country ?? null, j.mode ?? null,
  j.salaryMin ?? null, j.salaryMax ?? null, j.currency ?? null, j.salaryPeriod ?? null, j.postedAt ?? null, j.attribution ?? null
]

function getOffer(db: Db, id: number): Offer | undefined {
  const row = db.prepare('SELECT * FROM offers WHERE id = ?').get(id) as Row | undefined
  return row ? rowToOffer(row) : undefined
}

function requireOffer(db: Db, id: number): Offer {
  const offer = getOffer(db, id)
  if (!offer) throw new Error(`La oferta ${id} no existe`)
  return offer
}

export function upsertOffers(db: Db, jobs: OfferInput[], now: Date = new Date()): { inserted: Offer[]; updated: number } {
  const run = db.transaction(() => {
    const insertedIds: number[] = []
    let updated = 0
    for (const job of jobs) {
      const existing = db.prepare('SELECT id FROM offers WHERE source = ? AND external_id = ?').get(job.source, job.externalId) as
        | { id: number }
        | undefined
      if (existing) {
        db.prepare(
          `UPDATE offers SET url = ?, apply_url = ?, company = ?, title = ?, description = ?, location = ?, country = ?, mode = ?,
           salary_min = ?, salary_max = ?, currency = ?, salary_period = ?, posted_at = ?, attribution = ? WHERE id = ?`
        ).run(...fields(job), existing.id)
        updated++
      } else {
        const info = db
          .prepare(
            `INSERT INTO offers (url, apply_url, company, title, description, location, country, mode, salary_min, salary_max, currency,
             salary_period, posted_at, attribution, source, external_id, fetched_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(...fields(job), job.source, job.externalId, now.toISOString())
        insertedIds.push(Number(info.lastInsertRowid))
      }
    }
    return { inserted: insertedIds.map((id) => getOffer(db, id) as Offer), updated }
  })
  return run()
}

export function setOfferScore(db: Db, id: number, score: number, reasons: string[]): void {
  db.prepare('UPDATE offers SET score = ?, reasons = ? WHERE id = ?').run(Math.round(score), JSON.stringify(reasons), id)
}

export function listOffers(
  db: Db,
  filter: { status?: OfferStatus; minScore?: number; query?: string; source?: string } = {}
): Offer[] {
  const where: string[] = []
  const params: unknown[] = []
  if (filter.status) (where.push('status = ?'), params.push(filter.status))
  if (filter.minScore !== undefined) (where.push('score >= ?'), params.push(filter.minScore))
  if (filter.source) (where.push('source = ?'), params.push(filter.source))
  if (filter.query) {
    where.push('(company LIKE ? OR title LIKE ?)')
    params.push(`%${filter.query}%`, `%${filter.query}%`)
  }
  const sql = `SELECT * FROM offers ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY score IS NULL, score DESC, posted_at IS NULL, posted_at DESC, id DESC`
  return (db.prepare(sql).all(...params) as Row[]).map(rowToOffer)
}

export function dismissOffer(db: Db, id: number): Offer {
  requireOffer(db, id)
  db.prepare("UPDATE offers SET status = 'dismissed' WHERE id = ?").run(id)
  return requireOffer(db, id)
}

function salaryText(o: Offer): string | undefined {
  const suffix = o.salaryPeriod === 'month' ? '/mes' : o.salaryPeriod === 'year' ? '/año' : ''
  const unit = `${o.currency ? ` ${o.currency}` : ''}${suffix}`
  if (o.salaryMin !== undefined && o.salaryMax !== undefined) return `${o.salaryMin}–${o.salaryMax}${unit}`
  if (o.salaryMin !== undefined) return `desde ${o.salaryMin}${unit}`
  if (o.salaryMax !== undefined) return `hasta ${o.salaryMax}${unit}`
  return undefined
}

export function promoteOffer(db: Db, id: number): Lead {
  const offer = requireOffer(db, id)
  const salary = salaryText(offer)
  let lead: Lead
  try {
    lead = createLead(db, {
      company: offer.company,
      title: offer.title,
      url: offer.url,
      source: offer.source,
      ...(offer.country && { country: offer.country }),
      ...(salary && { salary }),
      ...(offer.mode && { mode: offer.mode }),
      ...(offer.score !== undefined && { score: offer.score })
    })
  } catch (e) {
    if (!(e instanceof DuplicateLeadError)) throw e
    const row = db.prepare('SELECT * FROM leads WHERE url = ?').get(normalizeUrl(offer.url))
    lead = rowToLead(row as Parameters<typeof rowToLead>[0])
  }
  db.prepare("UPDATE offers SET status = 'promoted', lead_id = ? WHERE id = ?").run(lead.id, id)
  return lead
}

export function countNewOffers(db: Db): number {
  return (db.prepare("SELECT COUNT(*) AS n FROM offers WHERE status = 'new'").get() as { n: number }).n
}
