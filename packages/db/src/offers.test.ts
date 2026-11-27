import { describe, expect, it } from 'vitest'
import {
  countNewOffers, createLead, dismissOffer, getLead, listOffers, openDb, promoteOffer, setOfferScore, upsertOffers,
  type OfferInput
} from './index'

const job = (n: number, over: Partial<OfferInput> = {}): OfferInput => ({
  source: 'getonbrd', externalId: `id-${n}`, url: `https://x.test/${n}`, company: `Empresa ${n}`, title: `Cargo ${n}`, description: 'texto', ...over
})

describe('offers', () => {
  it('upsertOffers inserts and returns the new offers', () => {
    const db = openDb(':memory:')
    const { inserted, updated } = upsertOffers(db, [job(1), job(2)])
    expect(inserted.map((o) => o.company)).toEqual(['Empresa 1', 'Empresa 2'])
    expect(inserted[0]).toMatchObject({ status: 'new', reasons: [] })
    expect(updated).toBe(0)
  })

  it('upsertOffers on a second run does not duplicate and keeps dismissed status and score', () => {
    const db = openDb(':memory:')
    const [first] = upsertOffers(db, [job(1)]).inserted
    setOfferScore(db, first!.id, 77, ['Coincide con 3 habilidades'])
    dismissOffer(db, first!.id)
    const second = upsertOffers(db, [job(1)])
    expect(second.inserted).toEqual([])
    expect(second.updated).toBe(1)
    const [kept] = listOffers(db)
    expect(kept).toMatchObject({ status: 'dismissed', score: 77, reasons: ['Coincide con 3 habilidades'] })
    expect(listOffers(db)).toHaveLength(1)
  })

  it('upsertOffers updates changed fields of an existing offer', () => {
    const db = openDb(':memory:')
    upsertOffers(db, [job(1)])
    upsertOffers(db, [job(1, { title: 'Cargo nuevo', salaryMax: 5000 })])
    expect(listOffers(db)[0]).toMatchObject({ title: 'Cargo nuevo', salaryMax: 5000 })
  })

  it('roundtrips the salary period and shows it in the lead salary text', () => {
    const db = openDb(':memory:')
    const [o] = upsertOffers(db, [job(1, { salaryMin: 900, salaryMax: 1200, currency: 'USD', salaryPeriod: 'month' })]).inserted
    expect(o!.salaryPeriod).toBe('month')
    expect(promoteOffer(db, o!.id).salary).toBe('900–1200 USD/mes')
  })

  it('migrates a database created before salary_period existed', () => {
    const db = openDb(':memory:')
    expect(db.prepare("SELECT name FROM pragma_table_info('offers') WHERE name = 'salary_period'").get()).toBeDefined()
  })

  it('treats the same externalId from different sources as different offers', () => {
    const db = openDb(':memory:')
    upsertOffers(db, [job(1), job(1, { source: 'lever', url: 'https://l.test/1' })])
    expect(listOffers(db)).toHaveLength(2)
  })

  it('roundtrips an offer with no optional fields', () => {
    const db = openDb(':memory:')
    upsertOffers(db, [job(1)])
    const [o] = listOffers(db)
    expect(o!.salaryMin).toBeUndefined()
    expect(o!.postedAt).toBeUndefined()
    expect(o!.country).toBeUndefined()
    expect(o!.score).toBeUndefined()
  })

  it('listOffers orders by score then postedAt with nulls last', () => {
    const db = openDb(':memory:')
    const { inserted } = upsertOffers(db, [
      job(1, { postedAt: '2026-01-01T00:00:00.000Z' }),
      job(2, { postedAt: '2026-01-05T00:00:00.000Z' }),
      job(3),
      job(4, { postedAt: '2026-01-03T00:00:00.000Z' })
    ])
    setOfferScore(db, inserted[0]!.id, 50, [])
    setOfferScore(db, inserted[1]!.id, 90, [])
    setOfferScore(db, inserted[3]!.id, 50, [])
    expect(listOffers(db).map((o) => o.company)).toEqual(['Empresa 2', 'Empresa 4', 'Empresa 1', 'Empresa 3'])
  })

  it('listOffers filters by status, minScore, query and source', () => {
    const db = openDb(':memory:')
    const { inserted } = upsertOffers(db, [job(1), job(2, { source: 'lever', title: 'Diseñadora' }), job(3)])
    setOfferScore(db, inserted[0]!.id, 80, [])
    setOfferScore(db, inserted[1]!.id, 30, [])
    dismissOffer(db, inserted[2]!.id)
    expect(listOffers(db, { status: 'new' })).toHaveLength(2)
    expect(listOffers(db, { minScore: 50 }).map((o) => o.id)).toEqual([inserted[0]!.id])
    expect(listOffers(db, { query: 'diseñ' }).map((o) => o.source)).toEqual(['lever'])
    expect(listOffers(db, { source: 'lever' })).toHaveLength(1)
  })

  it('promoteOffer creates a lead in Descubierta and marks the offer promoted', () => {
    const db = openDb(':memory:')
    const [o] = upsertOffers(db, [job(1, { country: 'Chile', mode: 'remoto', salaryMin: 900, salaryMax: 1200, currency: 'USD' })]).inserted
    setOfferScore(db, o!.id, 88, [])
    const lead = promoteOffer(db, o!.id)
    expect(lead).toMatchObject({ stage: 'Descubierta', company: 'Empresa 1', title: 'Cargo 1', source: 'getonbrd', country: 'Chile', mode: 'remoto', score: 88 })
    expect(lead.salary).toBe('900–1200 USD')
    expect(listOffers(db)[0]).toMatchObject({ status: 'promoted', leadId: lead.id })
  })

  it('promoteOffer returns the existing lead when the url is already a lead', () => {
    const db = openDb(':memory:')
    const existing = createLead(db, { company: 'Empresa 1', title: 'Cargo 1', url: 'https://x.test/1/?utm_source=a', source: 'manual' })
    const [o] = upsertOffers(db, [job(1)]).inserted
    const lead = promoteOffer(db, o!.id)
    expect(lead.id).toBe(existing.id)
    expect(getLead(db, existing.id)).toBeDefined()
    expect(listOffers(db)[0]).toMatchObject({ status: 'promoted', leadId: existing.id })
  })

  it('dismissOffer hides it from status new and rejects an unknown id', () => {
    const db = openDb(':memory:')
    const [o] = upsertOffers(db, [job(1)]).inserted
    expect(dismissOffer(db, o!.id).status).toBe('dismissed')
    expect(listOffers(db, { status: 'new' })).toEqual([])
    expect(() => dismissOffer(db, 999)).toThrow(/no existe/i)
    expect(() => promoteOffer(db, 999)).toThrow(/no existe/i)
  })

  it('countNewOffers counts only status new', () => {
    const db = openDb(':memory:')
    const { inserted } = upsertOffers(db, [job(1), job(2), job(3)])
    dismissOffer(db, inserted[0]!.id)
    promoteOffer(db, inserted[1]!.id)
    expect(countNewOffers(db)).toBe(1)
  })
})
