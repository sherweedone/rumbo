import { describe, expect, it } from 'vitest'
import { ashby } from './ashby'
import { boardCtx, loadFixture } from './board-test-utils'

const fixture = loadFixture('ashby.json')
const q = { keywords: [], countries: [] }

describe('ashby', () => {
  it('maps one posting to OfferInput', async () => {
    const [job] = await ashby.fetchJobs(q, boardCtx(fixture, ['Ashby']))
    const raw = fixture.jobs[0]
    expect(job).toMatchObject({
      source: 'ashby',
      externalId: raw.id,
      title: raw.title,
      url: raw.jobUrl,
      applyUrl: raw.applyUrl,
      company: 'Ashby',
      location: raw.location,
      mode: 'remoto',
      postedAt: new Date(raw.publishedAt).toISOString()
    })
  })

  it('maps workplaceType Hybrid, OnSite and Remote to mode and skips unlisted jobs', async () => {
    const make = (workplaceType: string, extra = {}) => ({ ...fixture.jobs[0], id: workplaceType + JSON.stringify(extra), workplaceType, isRemote: workplaceType === 'Remote', ...extra })
    const body = { jobs: [make('Hybrid'), make('OnSite'), make('Remote'), make('Remote', { isListed: false })] }
    const jobs = await ashby.fetchJobs(q, boardCtx(body, ['x']))
    expect(jobs.map((j) => j.mode)).toEqual(['hibrido', 'presencial', 'remoto'])
  })

  it('queries every board token and merges results', async () => {
    const c = boardCtx(fixture, ['one', 'two'])
    const jobs = await ashby.fetchJobs(q, c)
    expect(c.calls[0]).toContain('/job-board/one?includeCompensation=true')
    expect(jobs).toHaveLength(4)
  })

  it('a failing board does not hide the others, and all failing throws', async () => {
    expect(await ashby.fetchJobs(q, boardCtx(fixture, ['bad', 'good']))).toHaveLength(2)
    await expect(ashby.fetchJobs(q, boardCtx(fixture, ['bad']))).rejects.toThrow(/500/)
  })

  it('filters by keywords against title and description', async () => {
    expect(await ashby.fetchJobs({ keywords: ['zzzz-no-match'], countries: [] }, boardCtx(fixture, ['good']))).toEqual([])
    expect((await ashby.fetchJobs({ keywords: [fixture.jobs[0].title.split(' ')[0]], countries: [] }, boardCtx(fixture, ['good']))).length).toBeGreaterThan(0)
  })
})
