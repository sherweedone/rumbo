import { describe, expect, it } from 'vitest'
import { addNote, createLead, getTimeline, moveLead, openDb } from './index'

const mk = (n = 1) => ({ company: `C${n}`, title: 'Dev', url: `https://x.test/${n}`, source: 'getonbrd' })
const d = (s: string) => new Date(s)

describe('events', () => {
  it('moveLead records a stage event with from and to', () => {
    const db = openDb(':memory:')
    const lead = createLead(db, mk())
    const moved = moveLead(db, lead.id, 'Enviada', d('2026-01-02T00:00:00Z'))
    expect(moved.stage).toBe('Enviada')
    const [ev] = getTimeline(db, lead.id)
    expect(ev).toMatchObject({ kind: 'stage', from: 'Descubierta', to: 'Enviada' })
  })

  it('moveLead allows moving backwards and keeps both events', () => {
    const db = openDb(':memory:')
    const lead = createLead(db, mk())
    moveLead(db, lead.id, 'Enviada', d('2026-01-02T00:00:00Z'))
    const back = moveLead(db, lead.id, 'Preparada', d('2026-01-03T00:00:00Z'))
    expect(back.stage).toBe('Preparada')
    expect(getTimeline(db, lead.id).map((e) => e.to)).toEqual(['Enviada', 'Preparada'])
  })

  it('addNote appears in timeline in order', () => {
    const db = openDb(':memory:')
    const lead = createLead(db, mk())
    addNote(db, lead.id, 'segunda', d('2026-01-03T00:00:00Z'))
    addNote(db, lead.id, 'primera', d('2026-01-02T00:00:00Z'))
    expect(getTimeline(db, lead.id).map((e) => e.text)).toEqual(['primera', 'segunda'])
  })
})
