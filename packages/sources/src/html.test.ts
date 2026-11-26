import { describe, expect, it } from 'vitest'
import { decodeEntities, htmlToText } from './html'

describe('htmlToText', () => {
  it('strips tags, scripts and styles and decodes entities', () => {
    expect(htmlToText('<p>Hola &amp; <b>mundo</b></p><script>alert(1)</script><style>.a{}</style>')).toBe('Hola & mundo')
  })

  it('keeps list items on separate lines', () => {
    expect(htmlToText('<ul><li>Uno</li><li>Dos</li></ul>')).toBe('- Uno\n- Dos')
  })

  it('decodes escaped html such as Greenhouse content', () => {
    expect(htmlToText('&lt;p&gt;Hola&lt;br&gt;mundo&lt;/p&gt;')).toBe('Hola\nmundo')
  })

  it('decodes numeric entities and collapses blank lines', () => {
    expect(decodeEntities('caf&#233; &#x41; &nbsp;fin')).toBe('café A  fin')
    expect(htmlToText('<p>a</p><p></p><p></p><p>b</p>')).toBe('a\n\nb')
  })

  it('drops a dangling unfinished tag at the end', () => {
    expect(htmlToText('Hola <a href="https://x.test')).toBe('Hola')
  })

  it('returns an empty string for empty input', () => {
    expect(htmlToText('')).toBe('')
  })
})
