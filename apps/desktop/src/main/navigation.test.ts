import { describe, expect, it } from 'vitest'
import { isInternalUrl } from './navigation'

describe('isInternalUrl', () => {
  it('allows the dev server origin and the packaged renderer file', () => {
    expect(isInternalUrl('http://localhost:5173/', 'http://localhost:5173')).toBe(true)
    expect(isInternalUrl('file:///Applications/Rumbo.app/Contents/Resources/app.asar/out/renderer/index.html')).toBe(true)
  })

  it('blocks a dropped pdf, other files and websites', () => {
    expect(isInternalUrl('file:///Users/ana/Downloads/cv.pdf')).toBe(false)
    expect(isInternalUrl('https://evil.test/', 'http://localhost:5173')).toBe(false)
  })
})
