import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { weworkremotely } from './weworkremotely'
import type { SourceContext } from './types'

const fixture = readFileSync(join(__dirname, 'fixtures/wwr.xml'), 'utf8')

function ctx(xml: string): SourceContext & { calls: string[] } {
  const calls: string[] = []
  return {
    calls,
    fetch: (async (url: string) => (calls.push(url), new Response(xml, { status: 200 }))) as unknown as typeof fetch,
    boards: [],
    now: new Date('2026-11-26T00:00:00Z'),
    minGapMs: 0
  }
}

const q = { keywords: [], countries: [] }

describe('weworkremotely', () => {
  it('splits "Empresa: Cargo" title', async () => {
    const jobs = await weworkremotely.fetchJobs(q, ctx(fixture))
    expect(jobs).toHaveLength(2)
    expect(jobs[0]).toMatchObject({ company: 'Karat', title: 'Software Engineer Interviewer', source: 'weworkremotely' })
  })

  it('uses the whole title and a placeholder company when there is no colon', async () => {
    const xml = fixture.replace('Karat: Software Engineer Interviewer', 'Senior Dev')
    const [job] = await weworkremotely.fetchJobs(q, ctx(xml))
    expect(job).toMatchObject({ company: 'Empresa sin nombre', title: 'Senior Dev' })
  })

  it('maps region to location, mode remoto, url and guid', async () => {
    const [job] = await weworkremotely.fetchJobs(q, ctx(fixture))
    expect(job).toMatchObject({
      location: 'Anywhere in the World',
      mode: 'remoto',
      url: 'https://weworkremotely.com/remote-jobs/karat-software-engineer-interviewer',
      externalId: 'https://weworkremotely.com/remote-jobs/karat-software-engineer-interviewer'
    })
  })

  it('decodes escaped html description to plain text', async () => {
    const [job] = await weworkremotely.fetchJobs(q, ctx(fixture))
    expect(job!.description).not.toMatch(/<|&lt;|&gt;/)
    expect(job!.description.length).toBeGreaterThan(10)
  })

  it('parses pubDate to ISO', async () => {
    const [job] = await weworkremotely.fetchJobs(q, ctx(fixture))
    expect(job!.postedAt).toBe('2026-11-06T18:27:52.000Z')
  })

  it('returns [] for an empty channel', async () => {
    const empty = '<?xml version="1.0"?><rss version="2.0"><channel><title>x</title></channel></rss>'
    expect(await weworkremotely.fetchJobs(q, ctx(empty))).toEqual([])
  })

  it('handles a channel with a single item', async () => {
    const one = fixture.replace(/<item>[\s\S]*?<\/item>\s*(<item>)/, '$1')
    expect(await weworkremotely.fetchJobs(q, ctx(one))).toHaveLength(1)
  })

  it('filters by keywords on title and description', async () => {
    expect(await weworkremotely.fetchJobs({ keywords: ['karat'], countries: [] }, ctx(fixture))).toHaveLength(1)
    expect(await weworkremotely.fetchJobs({ keywords: ['zzzz-no-match'], countries: [] }, ctx(fixture))).toEqual([])
  })

  it('parses a real-size feed whose descriptions hold thousands of escaped entities', async () => {
    const big = '&lt;p&gt;Texto &amp;amp; m&#225;s&lt;/p&gt;'.repeat(800)
    const xml = fixture.replace(/(<item>[\s\S]*?)<description>[\s\S]*?<\/description>/, `$1<description>${big}</description>`)
    const jobs = await weworkremotely.fetchJobs(q, ctx(xml))
    expect(jobs).toHaveLength(2)
    expect(jobs[0]!.description).toContain('Texto & más')
  })
})
