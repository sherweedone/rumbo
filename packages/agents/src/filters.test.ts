import type { Filters, OfferInput } from '@rumbo/db/shared'
import { describe, expect, it } from 'vitest'
import { matchesFilters, toSearchQuery } from './filters'

const NOW = new Date('2026-11-26T00:00:00Z')
const base: OfferInput = { source: 's', externalId: '1', url: 'https://x.test/1', company: 'Acme', title: 'Dev', description: 'Trabajo con React' }
const none: Filters = { countries: [], modes: [], languages: [], include: [], exclude: [], blockedCompanies: [], easyApplyOnly: false }
const check = (job: Partial<OfferInput>, filters: Partial<Filters>) => matchesFilters({ ...base, ...job }, { ...none, ...filters }, NOW)

describe('matchesFilters', () => {
  it('keeps everything when no filters are set', () => {
    expect(check({}, {})).toEqual({ ok: true })
  })

  it('drops offers older than maxAgeDays', () => {
    expect(check({ postedAt: '2026-11-01T00:00:00Z' }, { maxAgeDays: 7 })).toMatchObject({ ok: false })
    expect(check({ postedAt: '2026-11-24T00:00:00Z' }, { maxAgeDays: 7 })).toEqual({ ok: true })
  })

  it('keeps an offer with no postedAt', () => {
    expect(check({}, { maxAgeDays: 7 })).toEqual({ ok: true })
  })

  it('drops a known country that does not match, ignoring case and accents', () => {
    expect(check({ country: 'Perú' }, { countries: ['Chile'] })).toMatchObject({ ok: false })
    expect(check({ country: 'peru' }, { countries: ['Perú'] })).toEqual({ ok: true })
  })

  it('keeps a remote offer with no country and an offer with unknown country', () => {
    expect(check({ mode: 'remoto' }, { countries: ['Chile'] })).toEqual({ ok: true })
    expect(check({}, { countries: ['Chile'] })).toEqual({ ok: true })
  })

  it('drops a known mode not in filters.modes', () => {
    expect(check({ mode: 'presencial' }, { modes: ['remoto'] })).toMatchObject({ ok: false })
    expect(check({}, { modes: ['remoto'] })).toEqual({ ok: true })
  })

  it('drops when max salary is below minSalary', () => {
    expect(check({ salaryMax: 1000 }, { minSalary: 2000 })).toMatchObject({ ok: false })
    expect(check({ salaryMax: 3000 }, { minSalary: 2000 })).toEqual({ ok: true })
    expect(check({ salaryMin: 500 }, { minSalary: 2000 })).toEqual({ ok: true })
  })

  it('normalizes monthly salaries to a yearly minimum', () => {
    expect(check({ salaryMax: 1200, salaryPeriod: 'month' }, { minSalary: 40000 })).toMatchObject({ ok: false })
    expect(check({ salaryMax: 5000, salaryPeriod: 'month' }, { minSalary: 40000 })).toEqual({ ok: true })
    expect(check({ salaryMax: 51000, salaryPeriod: 'year' }, { minSalary: 40000 })).toEqual({ ok: true })
  })

  it('keeps an offer with no salary', () => {
    expect(check({}, { minSalary: 2000 })).toEqual({ ok: true })
  })

  it('drops on excluded word in title or description ignoring accents and case', () => {
    expect(check({ description: 'Experiencia en PHP' }, { exclude: ['php'] })).toMatchObject({ ok: false })
    expect(check({ title: 'Diseñador' }, { exclude: ['disenador'] })).toMatchObject({ ok: false })
  })

  it('drops blocked companies case-insensitively', () => {
    expect(check({ company: 'MALA SA' }, { blockedCompanies: ['mala sa'] })).toMatchObject({ ok: false })
  })

  it('gives a short Spanish reason', () => {
    const r = check({ company: 'Mala' }, { blockedCompanies: ['mala'] })
    expect(r).toEqual({ ok: false, reason: expect.stringMatching(/bloquead/i) })
  })
})

describe('toSearchQuery', () => {
  it('uses include as keywords and passes countries and maxAgeDays', () => {
    expect(toSearchQuery({ ...none, include: ['react', 'node'], countries: ['Chile'], maxAgeDays: 14 })).toEqual({
      keywords: ['react', 'node'], countries: ['Chile'], maxAgeDays: 14
    })
  })

  it('omits maxAgeDays when not set', () => {
    expect(toSearchQuery(none)).toEqual({ keywords: [], countries: [] })
  })
})
