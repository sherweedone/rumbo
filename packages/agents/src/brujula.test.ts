import type { Filters, OfferInput } from '@rumbo/db/shared'
import { describe, expect, it } from 'vitest'
import { scoreOffer, type Profile } from './brujula'

const NOW = new Date('2026-11-26T00:00:00Z')
const none: Filters = { countries: [], modes: [], languages: [], include: [], exclude: [], blockedCompanies: [], easyApplyOnly: false }
const profile = (over: Partial<Filters> = {}, facts?: string[]): Profile => ({
  facts: facts ?? ['Desarrollé APIs REST con Node.js y PostgreSQL', 'Lideré un equipo de React y TypeScript'],
  filters: { ...none, ...over }
})
const offer = (over: Partial<OfferInput> = {}): OfferInput => ({
  source: 's', externalId: '1', url: 'https://x.test/1', company: 'Acme', title: 'Backend Node.js Developer',
  description: 'Buscamos experiencia con Node.js, PostgreSQL, REST APIs, React y TypeScript.', ...over
})
const unrelated = offer({ title: 'Chef de cocina', description: 'Cocinar pasta y dirigir la cocina del restaurante.' })

describe('scoreOffer', () => {
  it('scores a close match higher than an unrelated offer', () => {
    expect(scoreOffer(offer(), profile(), NOW).score).toBeGreaterThan(scoreOffer(unrelated, profile(), NOW).score + 30)
  })

  it('score is an integer between 0 and 100', () => {
    for (const o of [offer(), unrelated, offer({ salaryMax: 9e9, postedAt: '2026-11-25T00:00:00Z', mode: 'remoto' })]) {
      const { score } = scoreOffer(o, profile({ include: ['node'], modes: ['remoto'], minSalary: 1 }), NOW)
      expect(Number.isInteger(score)).toBe(true)
      expect(score).toBeGreaterThanOrEqual(0)
      expect(score).toBeLessThanOrEqual(100)
    }
  })

  it('same input gives the same score', () => {
    expect(scoreOffer(offer(), profile(), NOW)).toEqual(scoreOffer(offer(), profile(), NOW))
  })

  it('an excluded word caps the score at 20 and explains why', () => {
    const r = scoreOffer(offer({ description: 'Node.js PostgreSQL React TypeScript y también PHP' }), profile({ exclude: ['php'] }), NOW)
    expect(r.score).toBeLessThanOrEqual(20)
    expect(r.reasons.join(' ')).toContain('Contiene "php", que excluiste')
  })

  it('reasons mention the number of matched skills', () => {
    const r = scoreOffer(offer(), profile(), NOW)
    expect(r.reasons.some((x) => /Coincide con \d+ de tus \d+ habilidades/.test(x))).toBe(true)
  })

  it('adds points for include word in title, matching mode, salary and recency', () => {
    const plain = scoreOffer(offer(), profile(), NOW).score
    const boosted = scoreOffer(
      offer({ mode: 'remoto', salaryMax: 5000, postedAt: '2026-11-24T00:00:00Z' }),
      profile({ include: ['node'], modes: ['remoto'], minSalary: 3000 }),
      NOW
    )
    expect(boosted.score).toBeGreaterThan(plain)
    expect(boosted.reasons.join(' ')).toMatch(/modalidad/i)
  })

  it('compares monthly and yearly salaries on the same yearly scale', () => {
    const f = profile({ minSalary: 40000 })
    const monthlyEnough = scoreOffer(offer({ salaryMax: 5000, salaryPeriod: 'month' }), f, NOW)
    const yearlyEnough = scoreOffer(offer({ salaryMax: 60000, salaryPeriod: 'year' }), f, NOW)
    const monthlyTooLow = scoreOffer(offer({ salaryMax: 1200, salaryPeriod: 'month' }), f, NOW)
    expect(monthlyEnough.score).toBe(yearlyEnough.score)
    expect(monthlyTooLow.score).toBeLessThan(monthlyEnough.score)
  })

  it('no facts gives a score driven only by filters and does not throw', () => {
    const r = scoreOffer(offer({ mode: 'remoto' }), profile({ modes: ['remoto'] }, []), NOW)
    expect(r.score).toBeGreaterThan(0)
    expect(r.score).toBeLessThanOrEqual(40)
  })

  it('offer without description, salary or date does not throw', () => {
    expect(() => scoreOffer(offer({ description: '' }), profile({ minSalary: 1000 }), NOW)).not.toThrow()
  })

  it('ignores accents and case when matching skills', () => {
    const a = scoreOffer(offer({ description: 'EXPERIENCIA EN DISEÑO' }), profile({}, ['diseño de sistemas']), NOW).score
    const b = scoreOffer(offer({ description: 'experiencia en diseno' }), profile({}, ['DISEÑO de sistemas']), NOW).score
    expect(a).toBe(b)
  })
})
