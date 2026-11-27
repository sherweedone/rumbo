import { describe, expect, it } from 'vitest'
import { completeOnboarding, getBoards, getFilters, isOnboarded, openDb, saveBoards, saveFilters, type Filters } from './index'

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

describe('boards', () => {
  it('getBoards returns the verified defaults on a fresh db', () => {
    expect(getBoards(openDb(':memory:'))).toEqual({ greenhouse: ['stripe'], lever: ['palantir'], ashby: ['ashby'] })
  })

  it('saveBoards roundtrips, trims, de-duplicates and drops invalid tokens', () => {
    const db = openDb(':memory:')
    const saved = saveBoards(db, { greenhouse: [' gitlab ', 'GitLab', '', 'bad token!'], lever: ['a'], ashby: [] })
    expect(saved).toEqual({ greenhouse: ['gitlab'], lever: ['a'], ashby: [] })
    expect(getBoards(db)).toEqual(saved)
  })

  it('an empty list stays empty and does not bring the defaults back', () => {
    const db = openDb(':memory:')
    saveBoards(db, { greenhouse: [], lever: [], ashby: [] })
    expect(getBoards(db).lever).toEqual([])
  })
})
