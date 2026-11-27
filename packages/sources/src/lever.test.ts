import { describe, expect, it } from 'vitest'
import { boardCtx, loadFixture } from './board-test-utils'
import { lever } from './lever'

const fixture = loadFixture<any[]>('lever.json')
const q = { keywords: [], countries: [] }

describe('lever', () => {
  it('maps one posting to OfferInput', async () => {
    const [job] = await lever.fetchJobs(q, boardCtx(fixture, ['palantir']))
    const raw = fixture[0]
    expect(job).toMatchObject({
      source: 'lever',
      externalId: raw.id,
      title: raw.text,
      url: raw.hostedUrl,
      applyUrl: raw.applyUrl,
      company: 'palantir',
      location: raw.categories.location,
      postedAt: new Date(raw.createdAt).toISOString()
    })
    expect(job!.description.length).toBeGreaterThan(10)
  })

  it('maps workplaceType hybrid, remote and on-site to mode', async () => {
    const make = (workplaceType: string) => ({ ...fixture[0], id: workplaceType, workplaceType })
    const jobs = await lever.fetchJobs(q, boardCtx([make('hybrid'), make('remote'), make('on-site'), make('unspecified')], ['x']))
    expect(jobs.map((j) => j.mode)).toEqual(['hibrido', 'remoto', 'presencial', undefined])
  })

  it('queries every board token and merges results', async () => {
    const c = boardCtx(fixture, ['one', 'two'])
    const jobs = await lever.fetchJobs(q, c)
    expect(c.calls[0]).toContain('/postings/one?mode=json')
    expect(jobs).toHaveLength(4)
  })

  it('a failing board does not hide the others, and all failing throws', async () => {
    expect(await lever.fetchJobs(q, boardCtx(fixture, ['bad', 'good']))).toHaveLength(2)
    await expect(lever.fetchJobs(q, boardCtx(fixture, ['bad']))).rejects.toThrow(/500/)
  })

  it('filters by keywords against title and description', async () => {
    expect(await lever.fetchJobs({ keywords: ['zzzz-no-match'], countries: [] }, boardCtx(fixture, ['good']))).toEqual([])
    expect((await lever.fetchJobs({ keywords: [fixture[0].text.split(' ')[0]], countries: [] }, boardCtx(fixture, ['good']))).length).toBeGreaterThan(0)
  })

  it('throws a Spanish error on an object body such as a rate limit message', async () => {
    await expect(lever.fetchJobs(q, boardCtx({ ok: false, error: 'rate limited' }, ['good']))).rejects.toThrow(/respuesta inesperada/i)
  })

  it('drops postings without id, title or url and keeps the rest', async () => {
    expect(await lever.fetchJobs(q, boardCtx([{ text: 'x' }, { id: 'a', hostedUrl: 'https://l.test/a' }, fixture[0]], ['good']))).toHaveLength(1)
  })
})
