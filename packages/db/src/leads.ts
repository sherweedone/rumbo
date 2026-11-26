import type { Db } from './db'
import type { Stage } from './shared'

export type LeadMode = 'remoto' | 'hibrido' | 'presencial'

export type NewLead = {
  company: string
  title: string
  url: string
  source: string
  country?: string
  salary?: string
  mode?: LeadMode
  score?: number
  cvVersionId?: number
}

export type Lead = NewLead & { id: number; stage: Stage; createdAt: string; updatedAt: string }

export class DuplicateLeadError extends Error {
  constructor(public readonly url: string) {
    super(`Ya existe un lead con la URL ${url}`)
    this.name = 'DuplicateLeadError'
  }
}

type Row = {
  id: number
  company: string
  title: string
  url: string
  source: string
  country: string | null
  salary: string | null
  mode: LeadMode | null
  score: number | null
  cv_version_id: number | null
  stage: Stage
  created_at: string
  updated_at: string
}

export function rowToLead(r: Row): Lead {
  return {
    id: r.id,
    company: r.company,
    title: r.title,
    url: r.url,
    source: r.source,
    ...(r.country !== null && { country: r.country }),
    ...(r.salary !== null && { salary: r.salary }),
    ...(r.mode !== null && { mode: r.mode }),
    ...(r.score !== null && { score: r.score }),
    ...(r.cv_version_id !== null && { cvVersionId: r.cv_version_id }),
    stage: r.stage,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  }
}

export function createLead(db: Db, input: NewLead, now: Date = new Date()): Lead {
  const at = now.toISOString()
  try {
    const info = db
      .prepare(
        `INSERT INTO leads (company, title, url, source, country, salary, mode, score, cv_version_id, stage, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Descubierta', ?, ?)`
      )
      .run(
        input.company,
        input.title,
        input.url,
        input.source,
        input.country ?? null,
        input.salary ?? null,
        input.mode ?? null,
        input.score ?? null,
        input.cvVersionId ?? null,
        at,
        at
      )
    return getLead(db, Number(info.lastInsertRowid)) as Lead
  } catch (e) {
    if (e instanceof Error && 'code' in e && e.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw new DuplicateLeadError(input.url)
    }
    throw e
  }
}

export function getLead(db: Db, id: number): Lead | undefined {
  const row = db.prepare('SELECT * FROM leads WHERE id = ?').get(id) as Row | undefined
  return row ? rowToLead(row) : undefined
}

export function listLeads(db: Db, filter: { stage?: Stage; query?: string } = {}): Lead[] {
  const where: string[] = []
  const params: unknown[] = []
  if (filter.stage) {
    where.push('stage = ?')
    params.push(filter.stage)
  }
  if (filter.query) {
    where.push('(company LIKE ? OR title LIKE ?)')
    const q = `%${filter.query}%`
    params.push(q, q)
  }
  const sql = `SELECT * FROM leads ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id DESC`
  return (db.prepare(sql).all(...params) as Row[]).map(rowToLead)
}
