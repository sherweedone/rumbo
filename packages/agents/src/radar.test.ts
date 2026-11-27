import { createLead, getFilters, listOffers, openDb, saveBaseCv, saveFilters, type OfferInput } from '@rumbo/db'
import type { JobSource } from '@rumbo/sources'
import { describe, expect, it, vi } from 'vitest'
import { runRadar, type RadarEvent } from './radar'

const job = (source: string, n: number, over: Partial<OfferInput> = {}): OfferInput => ({
  source, externalId: `${source}-${n}`, url: `https://${source}.test/${n}`, company: `Empresa ${n}`, title: `Backend Node.js ${n}`,
  description: 'Node.js y PostgreSQL', ...over
})
const fake = (id: string, jobs: OfferInput[] | Error, needsBoards = false): JobSource => ({
  id, label: id, needsBoards,
  fetchJobs: vi.fn(async () => {
    if (jobs instanceof Error) throw jobs
    return jobs
  })
})
const opts = (sources: JobSource[], extra: Record<string, unknown> = {}) => ({ sources, boards: {}, now: new Date('2026-11-26T00:00:00Z'), ...extra })
const empty = { countries: [], modes: [], languages: [], include: [], exclude: [], blockedCompanies: [], easyApplyOnly: false }

describe('runRadar', () => {
  it('runs all sources and stores filtered offers with scores', async () => {
    const db = openDb(':memory:')
    saveBaseCv(db, 'cv', [{ text: 'Experiencia con Node.js y PostgreSQL', enabled: true }])
    const summary = await runRadar(db, opts([fake('a', [job('a', 1)]), fake('b', [job('b', 1), job('b', 2)])]))
    expect(summary.inserted).toBe(3)
    expect(summary.perSource).toMatchObject({ a: { found: 1, kept: 1 }, b: { found: 2, kept: 2 } })
    const offers = listOffers(db)
    expect(offers).toHaveLength(3)
    expect(offers.every((o) => typeof o.score === 'number' && o.reasons.length > 0)).toBe(true)
  })

  it('a source that throws is reported and the others still store', async () => {
    const db = openDb(':memory:')
    const summary = await runRadar(db, opts([fake('bad', new Error('Error 503 al consultar bad.test')), fake('ok', [job('ok', 1)])]))
    expect(summary.perSource['bad']).toMatchObject({ found: 0, kept: 0, error: expect.stringContaining('503') })
    expect(summary.perSource['ok']).toMatchObject({ found: 1, kept: 1 })
    expect(listOffers(db)).toHaveLength(1)
  })

  it('reports progress start and done per source, and error for a failing one', async () => {
    const db = openDb(':memory:')
    const events: RadarEvent[] = []
    await runRadar(db, opts([fake('a', [job('a', 1)]), fake('bad', new Error('boom'))], { onProgress: (e: RadarEvent) => events.push(e) }))
    expect(events.filter((e) => e.source === 'a').map((e) => e.state)).toEqual(['start', 'done'])
    expect(events.find((e) => e.source === 'a' && e.state === 'done')).toMatchObject({ found: 1, kept: 1 })
    expect(events.filter((e) => e.source === 'bad').map((e) => e.state)).toEqual(['start', 'error'])
  })

  it('a second run does not duplicate offers and does not rescore existing ones', async () => {
    const db = openDb(':memory:')
    const src = fake('a', [job('a', 1)])
    await runRadar(db, opts([src]))
    const second = await runRadar(db, opts([src]))
    expect(second.inserted).toBe(0)
    expect(listOffers(db)).toHaveLength(1)
  })

  it('does not store offers the filters drop but counts them in found', async () => {
    const db = openDb(':memory:')
    saveFilters(db, { ...empty, exclude: ['postgresql'] })
    const summary = await runRadar(db, opts([fake('a', [job('a', 1), job('a', 2, { description: 'Solo Node.js' })])]))
    expect(summary.perSource['a']).toMatchObject({ found: 2, kept: 1 })
    expect(listOffers(db)).toHaveLength(1)
  })

  it('works with no base cv and no filters saved', async () => {
    const db = openDb(':memory:')
    expect(getFilters(db).include).toEqual([])
    const summary = await runRadar(db, opts([fake('a', [job('a', 1)])]))
    expect(summary.inserted).toBe(1)
    expect(typeof listOffers(db)[0]!.score).toBe('number')
  })

  it('passes the boards of each source and the search query built from the filters', async () => {
    const db = openDb(':memory:')
    saveFilters(db, { ...empty, include: ['react'] })
    const src = fake('lever', [], true)
    await runRadar(db, opts([src], { boards: { lever: ['palantir'] } }))
    const [query, ctx] = (src.fetchJobs as ReturnType<typeof vi.fn>).mock.calls[0]!
    expect(query.keywords).toEqual(['react'])
    expect(ctx.boards).toEqual(['palantir'])
  })

  it('does not touch existing leads', async () => {
    const db = openDb(':memory:')
    createLead(db, { company: 'X', title: 'Y', url: 'https://x.test/1', source: 'manual' })
    await runRadar(db, opts([fake('a', [job('a', 1)])]))
    expect(listOffers(db)).toHaveLength(1)
  })

  it('drops unusable offers (empty title, bad url) without losing the good ones', async () => {
    const db = openDb(':memory:')
    const summary = await runRadar(db, opts([fake('a', [job('a', 1), job('a', 2, { title: '' }), job('a', 3, { url: 'javascript:alert(1)' })])]))
    expect(summary.perSource['a']).toMatchObject({ found: 3, kept: 1 })
    expect(listOffers(db)).toHaveLength(1)
  })
})
