import { describe, expect, it } from 'vitest'
import { computeMetrics, createLead, moveLead, openDb } from './index'

const mk = (n: number, source = 'getonbrd') => ({ company: `C${n}`, title: 'Dev', url: `https://x.test/${n}`, source })
const d = (s: string) => new Date(s)

describe('metrics', () => {
  it('metrics are zero-safe on empty db', () => {
    const m = computeMetrics(openDb(':memory:'))
    expect(m.total).toBe(0)
    expect(m.responseRate).toBe(0)
    expect(m.avgDaysToResponse).toBeNull()
    expect(m.byStage['Enviada']).toBe(0)
  })

  it('responseRate counts leads that reached Respuesta or later over leads that reached Enviada', () => {
    const db = openDb(':memory:')
    const a = createLead(db, mk(1))
    const b = createLead(db, mk(2))
    createLead(db, mk(3))
    moveLead(db, a.id, 'Enviada', d('2026-01-01T00:00:00Z'))
    moveLead(db, b.id, 'Enviada', d('2026-01-01T00:00:00Z'))
    moveLead(db, a.id, 'Respuesta', d('2026-01-03T00:00:00Z'))
    moveLead(db, a.id, 'Entrevista', d('2026-01-05T00:00:00Z'))
    const m = computeMetrics(db)
    expect(m.total).toBe(3)
    expect(m.responseRate).toBe(0.5)
    expect(m.avgDaysToResponse).toBe(2)
    expect(m.byStage['Entrevista']).toBe(1)
    expect(m.bySource['getonbrd']).toEqual({ sent: 2, responded: 1 })
  })

  it('avgDaysToResponse is null with no responses', () => {
    const db = openDb(':memory:')
    const a = createLead(db, mk(1))
    moveLead(db, a.id, 'Enviada', d('2026-01-01T00:00:00Z'))
    expect(computeMetrics(db).avgDaysToResponse).toBeNull()
  })
})
