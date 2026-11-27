import { describe, expect, it } from 'vitest'
import { badgeText } from './badge'

describe('badgeText', () => {
  it('hides zero and negative counts', () => {
    expect(badgeText(0)).toBe('')
    expect(badgeText(-3)).toBe('')
  })
  it('shows the number and caps at 99+', () => {
    expect(badgeText(7)).toBe('7')
    expect(badgeText(99)).toBe('99')
    expect(badgeText(100)).toBe('99+')
  })
})
