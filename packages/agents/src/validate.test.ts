import type { OfferInput } from '@rumbo/db/shared'
import { describe, expect, it } from 'vitest'
import { isUsableOffer } from './validate'

const ok: OfferInput = { source: 's', externalId: '1', url: 'https://x.test/1', company: 'Acme', title: 'Dev', description: '' }

describe('isUsableOffer', () => {
  it('accepts a complete offer', () => expect(isUsableOffer(ok)).toBe(true))
  it('rejects empty title, company or externalId', () => {
    expect(isUsableOffer({ ...ok, title: '  ' })).toBe(false)
    expect(isUsableOffer({ ...ok, company: '' })).toBe(false)
    expect(isUsableOffer({ ...ok, externalId: '' })).toBe(false)
  })
  it('rejects urls that are not http or https', () => {
    expect(isUsableOffer({ ...ok, url: 'javascript:alert(1)' })).toBe(false)
    expect(isUsableOffer({ ...ok, url: 'file:///etc/passwd' })).toBe(false)
    expect(isUsableOffer({ ...ok, url: 'hola' })).toBe(false)
  })
  it('rejects non-string fields from a misbehaving api', () => {
    expect(isUsableOffer({ ...ok, title: 5 as unknown as string })).toBe(false)
  })
})
