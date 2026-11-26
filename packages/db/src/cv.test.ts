import { describe, expect, it } from 'vitest'
import { getBaseCv, openDb, saveBaseCv } from './index'

describe('base cv', () => {
  it('getBaseCv is undefined on a fresh db', () => {
    expect(getBaseCv(openDb(':memory:'))).toBeUndefined()
  })

  it('saveBaseCv then getBaseCv roundtrips facts', () => {
    const db = openDb(':memory:')
    saveBaseCv(db, 'texto del cv', [{ text: 'Hecho uno', enabled: true }, { text: 'Hecho dos', enabled: false }])
    const cv = getBaseCv(db)!
    expect(cv.text).toBe('texto del cv')
    expect(cv.facts.map((f) => [f.text, f.enabled])).toEqual([['Hecho uno', true], ['Hecho dos', false]])
  })

  it('saving again replaces the previous base cv', () => {
    const db = openDb(':memory:')
    saveBaseCv(db, 'uno', [{ text: 'A', enabled: true }])
    saveBaseCv(db, 'dos', [{ text: 'B', enabled: true }])
    const cv = getBaseCv(db)!
    expect(cv.text).toBe('dos')
    expect(cv.facts).toHaveLength(1)
  })

  it('rejects an empty cv text', () => {
    expect(() => saveBaseCv(openDb(':memory:'), '   ', [])).toThrow(/vac/i)
  })
})
