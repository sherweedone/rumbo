import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DuplicateLeadError, InvalidLeadError, createLead, listLeads, openDb } from './index'

const base = { company: 'Acme', title: 'Dev', url: 'https://x.test/1', source: 'getonbrd' }

describe('leads', () => {
  it('createLead stores lead in Descubierta', () => {
    const db = openDb(':memory:')
    const lead = createLead(db, base)
    expect(lead.id).toBeGreaterThan(0)
    expect(lead.stage).toBe('Descubierta')
    expect(lead.company).toBe('Acme')
  })

  it('createLead rejects duplicate url with DuplicateLeadError', () => {
    const db = openDb(':memory:')
    createLead(db, base)
    expect(() => createLead(db, { ...base, company: 'Other' })).toThrow(DuplicateLeadError)
  })

  it('listLeads filters by stage and by query on company or title', () => {
    const db = openDb(':memory:')
    createLead(db, base)
    createLead(db, { ...base, company: 'Zeta', title: 'Designer', url: 'https://x.test/2' })
    expect(listLeads(db)).toHaveLength(2)
    expect(listLeads(db, { query: 'zet' }).map((l) => l.company)).toEqual(['Zeta'])
    expect(listLeads(db, { query: 'dev' }).map((l) => l.company)).toEqual(['Acme'])
    expect(listLeads(db, { stage: 'Enviada' })).toHaveLength(0)
  })

  it('openDb migrates twice without error', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'rumbo-')), 'a.db')
    const first = openDb(path)
    createLead(first, base)
    first.close()
    const second = openDb(path)
    expect(listLeads(second)).toHaveLength(1)
  })
})

describe('lead urls', () => {
  it('createLead treats trailing slash, tracking params, hash and host case as the same url', () => {
    const db = openDb(':memory:')
    createLead(db, { ...base, url: 'https://Jobs.Test/job' })
    for (const url of ['https://jobs.test/job/', 'https://jobs.test/job?utm_source=x', 'https://jobs.test/job#apply']) {
      expect(() => createLead(db, { ...base, url })).toThrow(DuplicateLeadError)
    }
  })

  it('createLead keeps meaningful query params as different jobs', () => {
    const db = openDb(':memory:')
    createLead(db, { ...base, url: 'https://jobs.test/view?id=1' })
    expect(() => createLead(db, { ...base, url: 'https://jobs.test/view?id=2' })).not.toThrow()
  })

  it('createLead rejects non-http urls with InvalidLeadError', () => {
    const db = openDb(':memory:')
    expect(() => createLead(db, { ...base, url: 'hola' })).toThrow(InvalidLeadError)
    expect(() => createLead(db, { ...base, url: 'file:///etc/passwd' })).toThrow(InvalidLeadError)
  })
})
