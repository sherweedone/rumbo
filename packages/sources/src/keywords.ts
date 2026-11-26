const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

// Sin palabras clave todo coincide. Con varias, basta una.
export function matchesKeywords(text: string, keywords: string[]): boolean {
  if (keywords.length === 0) return true
  const hay = normalize(text)
  return keywords.some((k) => k.trim() !== '' && hay.includes(normalize(k.trim())))
}
