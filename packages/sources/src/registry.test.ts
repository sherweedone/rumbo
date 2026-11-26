import { describe, expect, it } from 'vitest'
import { ALL_SOURCES, DEFAULT_BOARDS, getSource } from './index'

describe('registry', () => {
  it('lists the six sources with unique ids', () => {
    expect(ALL_SOURCES.map((s) => s.id)).toEqual(['getonbrd', 'remoteok', 'weworkremotely', 'greenhouse', 'lever', 'ashby'])
  })

  it('getSource finds by id and returns undefined for unknown', () => {
    expect(getSource('lever')?.label).toBe('Lever')
    expect(getSource('nope')).toBeUndefined()
  })

  it('only company-board sources need boards and have defaults', () => {
    expect(ALL_SOURCES.filter((s) => s.needsBoards).map((s) => s.id)).toEqual(Object.keys(DEFAULT_BOARDS))
  })
})
