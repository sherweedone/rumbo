import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { remoteok } from './remoteok'
import type { SourceContext } from './types'

const fixture = JSON.parse(readFileSync(join(__dirname, 'fixtures/remoteok.json'), 'utf8')) as Record<string, any>[]

function ctx(body: unknown): SourceContext & { calls: string[] } {
  const calls: string[] = []
  return {
    calls,
    fetch: (async (url: string) => (calls.push(url), new Response(JSON.stringify(body), { status: 200 }))) as unknown as typeof fetch,
    boards: [],
    now: new Date('2026-11-26T00:00:00Z'),
    minGapMs: 0
  }
}

describe('remoteok', () => {
  it('skips the legal notice element', async () => {
    const c = ctx(fixture)
    const jobs = await remoteok.fetchJobs({ keywords: [], countries: [] }, c)
    expect(jobs).toHaveLength(fixture.length - 1)
    expect(jobs.every((j) => j.company && j.title)).toBe(true)
    expect(c.calls).toEqual(['https://remoteok.com/api'])
  })

  it('maps position, company, tags in description and salary', async () => {
    const job: Record<string, any> = { ...fixture[1]!, salary_min: 51000, salary_max: 70000 }
    const [mapped] = await remoteok.fetchJobs({ keywords: [], countries: [] }, ctx([fixture[0], job]))
    expect(mapped).toMatchObject({
      source: 'remoteok',
      externalId: String(job.id),
      title: job.position,
      company: job.company,
      url: job.url,
      salaryMin: 51000,
      salaryMax: 70000,
      currency: 'USD',
      postedAt: new Date(job.date).toISOString()
    })
    expect(mapped!.description).toContain(`Etiquetas: ${job.tags.join(', ')}`)
    expect(mapped!.description).not.toMatch(/<[a-z]/i)
  })

  it('sets mode remoto and attribution "Remote OK", and no salary when zero', async () => {
    const [mapped] = await remoteok.fetchJobs({ keywords: [], countries: [] }, ctx([fixture[0], { ...fixture[1]!, salary_min: 0, salary_max: 0 }]))
    expect(mapped!.mode).toBe('remoto')
    expect(mapped!.attribution).toBe('Remote OK')
    expect(mapped!.salaryMin).toBeUndefined()
    expect(mapped!.currency).toBeUndefined()
  })

  it('filters by keywords against position and tags', async () => {
    const lyra = fixture[1]!
    const hit = await remoteok.fetchJobs({ keywords: [String(lyra.position).split(' ')[0]!.toLowerCase()], countries: [] }, ctx(fixture))
    expect(hit.some((j) => j.externalId === String(lyra.id))).toBe(true)
    const none = await remoteok.fetchJobs({ keywords: ['zzzz-no-match'], countries: [] }, ctx(fixture))
    expect(none).toEqual([])
  })

  it('returns [] when only the legal notice comes back', async () => {
    expect(await remoteok.fetchJobs({ keywords: [], countries: [] }, ctx([fixture[0]]))).toEqual([])
  })

  it('sets the salary period to year', async () => {
    const [mapped] = await remoteok.fetchJobs({ keywords: [], countries: [] }, ctx([fixture[0], { ...fixture[1]!, salary_min: 51000, salary_max: 70000 }]))
    expect(mapped!.salaryPeriod).toBe('year')
  })

  it('throws a Spanish error when the api answers with an object instead of a list', async () => {
    await expect(remoteok.fetchJobs({ keywords: [], countries: [] }, ctx({ error: 'rate limit' }))).rejects.toThrow(/respuesta inesperada/i)
  })
})
