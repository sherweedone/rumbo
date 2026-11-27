import type { OfferInput } from '@rumbo/db/shared'
import { XMLParser } from 'fast-xml-parser'
import { htmlToText } from './html'
import { createHttp } from './http'
import { matchesKeywords } from './keywords'
import type { JobSource } from './types'

const FEED = 'https://weworkremotely.com/categories/remote-programming-jobs.rss'

type Item = { title?: string; region?: string; description?: string; pubDate?: string; guid?: string; link?: string }

function splitTitle(raw: string): { company: string; title: string } {
  const at = raw.indexOf(': ')
  return at > 0 ? { company: raw.slice(0, at).trim(), title: raw.slice(at + 2).trim() } : { company: 'Empresa sin nombre', title: raw.trim() }
}

function toOffer(item: Item): OfferInput {
  const { company, title } = splitTitle(item.title ?? '')
  const link = item.link ?? item.guid ?? ''
  return {
    source: 'weworkremotely',
    externalId: item.guid ?? link,
    url: link,
    company,
    title,
    description: htmlToText(item.description ?? ''),
    ...(item.region && { location: item.region }),
    mode: 'remoto',
    ...(item.pubDate && !Number.isNaN(Date.parse(item.pubDate)) && { postedAt: new Date(item.pubDate).toISOString() })
  }
}

export const weworkremotely: JobSource = {
  id: 'weworkremotely',
  label: 'We Work Remotely',
  needsBoards: false,
  async fetchJobs(query, ctx) {
    const http = createHttp(ctx.fetch, { minGapMs: ctx.minGapMs })
    const xml = await http.getText(FEED)
    const parsed = new XMLParser({
      parseTagValue: false,
      trimValues: true,
      // Las descripciones reales traen miles de entidades. Los límites por defecto del lector las rechazan.
      processEntities: { enabled: true, maxTotalExpansions: 1_000_000, maxExpandedLength: 10_000_000 }
    }).parse(xml) as {
      rss?: { channel?: { item?: Item | Item[] } }
    }
    const raw = parsed.rss?.channel?.item
    const items = Array.isArray(raw) ? raw : raw ? [raw] : []
    return items
      .filter((i) => i.link || i.guid)
      .map(toOffer)
      .filter((o) => matchesKeywords(`${o.title} ${o.company} ${o.description}`, query.keywords))
  }
}
