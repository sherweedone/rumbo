import type { Db } from './db'
import { STAGES, type Stage } from './shared'

export type Metrics = {
  total: number
  byStage: Record<Stage, number>
  responseRate: number
  avgDaysToResponse: number | null
  bySource: Record<string, { sent: number; responded: number }>
}

const RESPONDED: readonly Stage[] = ['Respuesta', 'Entrevista', 'Oferta', 'Contratado']
const SENT: readonly Stage[] = ['Enviada', 'Vista', ...RESPONDED]
const DAY_MS = 86_400_000

type EventRow = { lead_id: number; to_stage: Stage; at: string; source: string }

export function computeMetrics(db: Db): Metrics {
  const byStage = Object.fromEntries(STAGES.map((s) => [s, 0])) as Record<Stage, number>
  const stageRows = db.prepare('SELECT stage, COUNT(*) AS n FROM leads GROUP BY stage').all() as {
    stage: Stage
    n: number
  }[]
  let total = 0
  for (const r of stageRows) {
    byStage[r.stage] = r.n
    total += r.n
  }

  const events = db
    .prepare(
      `SELECT e.lead_id, e.to_stage, e.at, l.source FROM lead_events e
       JOIN leads l ON l.id = e.lead_id WHERE e.kind = 'stage' ORDER BY e.at ASC, e.id ASC`
    )
    .all() as EventRow[]

  const firstSent = new Map<number, string>()
  const firstResponse = new Map<number, string>()
  const sourceOf = new Map<number, string>()
  for (const e of events) {
    sourceOf.set(e.lead_id, e.source)
    if (SENT.includes(e.to_stage) && !firstSent.has(e.lead_id)) firstSent.set(e.lead_id, e.at)
    if (RESPONDED.includes(e.to_stage) && !firstResponse.has(e.lead_id)) firstResponse.set(e.lead_id, e.at)
  }

  const bySource: Metrics['bySource'] = {}
  for (const [id, source] of sourceOf) {
    if (!firstSent.has(id)) continue
    const prev = bySource[source] ?? { sent: 0, responded: 0 }
    bySource[source] = { sent: prev.sent + 1, responded: prev.responded + (firstResponse.has(id) ? 1 : 0) }
  }

  const sent = firstSent.size
  const responded = [...firstSent.keys()].filter((id) => firstResponse.has(id))
  const days = responded.map(
    (id) => (Date.parse(firstResponse.get(id) as string) - Date.parse(firstSent.get(id) as string)) / DAY_MS
  )
  return {
    total,
    byStage,
    responseRate: sent === 0 ? 0 : responded.length / sent,
    avgDaysToResponse: days.length === 0 ? null : days.reduce((a, b) => a + b, 0) / days.length,
    bySource
  }
}
