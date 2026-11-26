import { describe, expect, it } from 'vitest'
import { completeOnboarding, getFilters, isOnboarded, openDb, saveFilters, type Filters } from './index'

describe('settings', () => {
  it('getFilters returns defaults on a fresh db', () => {
    expect(getFilters(openDb(':memory:'))).toEqual({
      countries: [], modes: [], languages: [], include: [], exclude: [], blockedCompanies: [], easyApplyOnly: false
    })
  })

  it('saveFilters roundtrips', () => {
    const db = openDb(':memory:')
    const f: Filters = {
      countries: ['Chile'], modes: ['remoto', 'hibrido'], languages: ['es', 'en'], minSalary: 3000, level: 'senior',
      include: ['react'], exclude: ['php'], blockedCompanies: ['Mala SA'], maxAgeDays: 7, easyApplyOnly: true
    }
    expect(saveFilters(db, f)).toEqual(f)
    expect(getFilters(db)).toEqual(f)
  })

  it('saveFilters trims entries and drops empty ones and duplicates', () => {
    const saved = saveFilters(openDb(':memory:'), {
      countries: [' Chile ', '', 'chile', 'Perú'], modes: [], languages: [], include: [], exclude: [], blockedCompanies: [], easyApplyOnly: false
    })
    expect(saved.countries).toEqual(['Chile', 'Perú'])
  })

  it('onboarding flag starts false and completeOnboarding sets it', () => {
    const db = openDb(':memory:')
    expect(isOnboarded(db)).toBe(false)
    completeOnboarding(db)
    expect(isOnboarded(db)).toBe(true)
  })
})
