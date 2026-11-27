import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { getonbrd } from './getonbrd'
import type { SourceContext } from './types'

const fixture = JSON.parse(readFileSync(join(__dirname, 'fixtures/getonbrd.json'), 'utf8'))
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 })

function ctx(fetchImpl: (url: string) => Response | Promise<Response>): SourceContext & { calls: string[] } {
  const calls: string[] = []
  return {
    calls,
    fetch: (async (url: string) => (calls.push(url), fetchImpl(url))) as unknown as typeof fetch,
    boards: [],
    now: new Date('2026-11-26T00:00:00Z'),
    minGapMs: 0
  }
}

const onePage = { ...fixture, meta: { ...fixture.meta, total_pages: 1 } }

describe('getonbrd', () => {
  it('maps title, company, url, plain description and salary range', async () => {
    const [first] = await getonbrd.fetchJobs({ keywords: ['developer'], countries: [] }, ctx(() => json(onePage)))
    expect(first).toMatchObject({
      source: 'getonbrd',
      title: fixture.data[0].attributes.title,
      url: fixture.data[0].links.public_url,
      externalId: fixture.data[0].id,
      salaryMin: fixture.data[0].attributes.min_salary,
      salaryMax: fixture.data[0].attributes.max_salary,
      currency: 'USD'
    })
    expect(first!.company).toBe(fixture.data[0].attributes.company.data.attributes.name)
    expect(first!.description).not.toMatch(/<[a-z]/i)
    expect(first!.description.length).toBeGreaterThan(20)
  })

  it('converts published_at seconds to ISO', async () => {
    const [first] = await getonbrd.fetchJobs({ keywords: ['developer'], countries: [] }, ctx(() => json(onePage)))
    expect(first!.postedAt).toBe(new Date(fixture.data[0].attributes.published_at * 1000).toISOString())
  })

  it('maps remote true to mode remoto and a country name to country', async () => {
    const jobs = await getonbrd.fetchJobs({ keywords: ['developer'], countries: [] }, ctx(() => json(onePage)))
    const remote = jobs.find((j) => j.externalId === fixture.data[0].id)!
    expect(remote.mode).toBe('remoto')
    const local = jobs.find((j) => j.externalId === fixture.data[1].id)!
    expect(local.country).toBe(fixture.data[1].attributes.countries[0])
  })

  it('queries once per keyword and de-duplicates by id', async () => {
    const c = ctx(() => json(onePage))
    const jobs = await getonbrd.fetchJobs({ keywords: ['react', 'node'], countries: [] }, c)
    expect(c.calls).toHaveLength(2)
    expect(c.calls[0]).toContain('query=react')
    expect(c.calls[1]).toContain('query=node')
    expect(jobs).toHaveLength(2)
  })

  it('stops paging after 3 pages even if the api has more', async () => {
    const c = ctx(() => json(fixture))
    await getonbrd.fetchJobs({ keywords: ['x'], countries: [] }, c)
    expect(c.calls).toHaveLength(3)
    expect(c.calls[2]).toContain('page=3')
  })

  it('returns [] for an empty data array', async () => {
    const jobs = await getonbrd.fetchJobs({ keywords: ['x'], countries: [] }, ctx(() => json({ data: [], meta: { total_pages: 1 } })))
    expect(jobs).toEqual([])
  })

  it('searches without a query when there are no keywords', async () => {
    const c = ctx(() => json(onePage))
    await getonbrd.fetchJobs({ keywords: [], countries: [] }, c)
    expect(c.calls).toHaveLength(1)
    expect(c.calls[0]).not.toContain('query=')
  })

  it('skips a malformed item and keeps the rest', async () => {
    const broken = { ...onePage, data: [{ id: 'sin-atributos' }, { id: 'sin-titulo', attributes: {} }, ...onePage.data] }
    const jobs = await getonbrd.fetchJobs({ keywords: ['x'], countries: [] }, ctx(() => json(broken)))
    expect(jobs).toHaveLength(2)
  })

  it('sets the salary period to month', async () => {
    const [first] = await getonbrd.fetchJobs({ keywords: ['x'], countries: [] }, ctx(() => json(onePage)))
    expect(first!.salaryPeriod).toBe('month')
  })
})
