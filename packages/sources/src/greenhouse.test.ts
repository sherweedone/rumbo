import { describe, expect, it } from 'vitest'
import { boardCtx, loadFixture } from './board-test-utils'
import { greenhouse } from './greenhouse'

const fixture = loadFixture('greenhouse.json')
const q = { keywords: [], countries: [] }

describe('greenhouse', () => {
  it('maps one posting to OfferInput', async () => {
    const [job] = await greenhouse.fetchJobs(q, boardCtx(fixture, ['good']))
    const raw = fixture.jobs[0]
    expect(job).toMatchObject({
      source: 'greenhouse',
      externalId: String(raw.id),
      title: raw.title,
      url: raw.absolute_url,
      company: raw.company_name,
      location: raw.location.name,
      postedAt: new Date(raw.first_published).toISOString()
    })
    expect(job!.description).not.toMatch(/<|&lt;/)
    expect(job!.description).toContain('Who we are')
  })

  it('maps a remote location to mode remoto and leaves others unset', async () => {
    const remote = { jobs: [{ ...fixture.jobs[0], location: { name: 'Remote - US' } }, fixture.jobs[1]] }
    const jobs = await greenhouse.fetchJobs(q, boardCtx(remote, ['good']))
    expect(jobs[0]!.mode).toBe('remoto')
    expect(jobs[1]!.mode).toBeUndefined()
  })

  it('queries every board token and merges results', async () => {
    const c = boardCtx(fixture, ['one', 'two'])
    const jobs = await greenhouse.fetchJobs(q, c)
    expect(c.calls).toHaveLength(2)
    expect(c.calls[0]).toContain('/boards/one/jobs?content=true')
    expect(jobs).toHaveLength(4)
  })

  it('a failing board does not hide the others', async () => {
    const jobs = await greenhouse.fetchJobs(q, boardCtx(fixture, ['bad', 'good']))
    expect(jobs).toHaveLength(2)
  })

  it('throws only when every board fails', async () => {
    await expect(greenhouse.fetchJobs(q, boardCtx(fixture, ['bad']))).rejects.toThrow(/500/)
  })

  it('returns [] with no boards configured', async () => {
    expect(await greenhouse.fetchJobs(q, boardCtx(fixture, []))).toEqual([])
  })

  it('filters by keywords against title and description', async () => {
    const title = fixture.jobs[0].title.split(' ')[0]
    const hit = await greenhouse.fetchJobs({ keywords: [title], countries: [] }, boardCtx(fixture, ['good']))
    expect(hit.length).toBeGreaterThan(0)
    expect(await greenhouse.fetchJobs({ keywords: ['zzzz-no-match'], countries: [] }, boardCtx(fixture, ['good']))).toEqual([])
  })

  it('drops a job without title or url and keeps the rest', async () => {
    const body = { jobs: [{ id: 1 }, { id: 2, title: 'Sin url' }, fixture.jobs[0]] }
    expect(await greenhouse.fetchJobs(q, boardCtx(body, ['good']))).toHaveLength(1)
  })

  it('throws a Spanish error when jobs is not a list', async () => {
    await expect(greenhouse.fetchJobs(q, boardCtx({ jobs: { error: 'x' } }, ['good']))).rejects.toThrow(/respuesta inesperada/i)
  })
})
