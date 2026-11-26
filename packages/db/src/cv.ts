import type { Db } from './db'

export type Fact = { id: number; text: string; enabled: boolean }
export type FactInput = { text: string; enabled: boolean }
export type BaseCv = { id: number; text: string; facts: Fact[] }

export function saveBaseCv(db: Db, text: string, facts: FactInput[], now: Date = new Date()): { id: number } {
  if (text.trim().length === 0) throw new Error('El CV no puede estar vacío')
  const run = db.transaction(() => {
    db.exec('DELETE FROM base_cv')
    const info = db.prepare('INSERT INTO base_cv (text, created_at) VALUES (?, ?)').run(text, now.toISOString())
    const id = Number(info.lastInsertRowid)
    const insert = db.prepare('INSERT INTO cv_facts (cv_id, text, enabled, position) VALUES (?, ?, ?, ?)')
    facts.forEach((f, i) => insert.run(id, f.text, f.enabled ? 1 : 0, i))
    return { id }
  })
  return run()
}

export function getBaseCv(db: Db): BaseCv | undefined {
  const cv = db.prepare('SELECT id, text FROM base_cv ORDER BY id DESC LIMIT 1').get() as
    | { id: number; text: string }
    | undefined
  if (!cv) return undefined
  const rows = db
    .prepare('SELECT id, text, enabled FROM cv_facts WHERE cv_id = ? ORDER BY position ASC')
    .all(cv.id) as { id: number; text: string; enabled: number }[]
  return { id: cv.id, text: cv.text, facts: rows.map((r) => ({ id: r.id, text: r.text, enabled: r.enabled === 1 })) }
}
