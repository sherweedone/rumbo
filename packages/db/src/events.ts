import type { Db } from './db'
import type { Stage } from './shared'
import { getLead, type Lead } from './leads'

export type LeadEvent = {
  id: number
  leadId: number
  kind: 'stage' | 'note'
  from?: Stage
  to?: Stage
  text?: string
  at: string
}

type EventRow = {
  id: number
  lead_id: number
  kind: 'stage' | 'note'
  from_stage: Stage | null
  to_stage: Stage | null
  text: string | null
  at: string
}

function rowToEvent(r: EventRow): LeadEvent {
  return {
    id: r.id,
    leadId: r.lead_id,
    kind: r.kind,
    ...(r.from_stage !== null && { from: r.from_stage }),
    ...(r.to_stage !== null && { to: r.to_stage }),
    ...(r.text !== null && { text: r.text }),
    at: r.at
  }
}

export function moveLead(db: Db, id: number, to: Stage, at: Date = new Date()): Lead {
  const run = db.transaction(() => {
    const current = getLead(db, id)
    if (!current) throw new Error(`Lead ${id} no existe`)
    const iso = at.toISOString()
    db.prepare('UPDATE leads SET stage = ?, updated_at = ? WHERE id = ?').run(to, iso, id)
    db.prepare(
      `INSERT INTO lead_events (lead_id, kind, from_stage, to_stage, at) VALUES (?, 'stage', ?, ?, ?)`
    ).run(id, current.stage, to, iso)
    return getLead(db, id) as Lead
  })
  return run()
}

export function addNote(db: Db, id: number, text: string, at: Date = new Date()): LeadEvent {
  if (!getLead(db, id)) throw new Error(`Lead ${id} no existe`)
  const info = db
    .prepare(`INSERT INTO lead_events (lead_id, kind, text, at) VALUES (?, 'note', ?, ?)`)
    .run(id, text, at.toISOString())
  const row = db.prepare('SELECT * FROM lead_events WHERE id = ?').get(Number(info.lastInsertRowid)) as EventRow
  return rowToEvent(row)
}

export function getTimeline(db: Db, id: number): LeadEvent[] {
  const rows = db
    .prepare('SELECT * FROM lead_events WHERE lead_id = ? ORDER BY at ASC, id ASC')
    .all(id) as EventRow[]
  return rows.map(rowToEvent)
}
