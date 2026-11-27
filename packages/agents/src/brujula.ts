import type { Filters, OfferInput } from '@rumbo/db/shared'
import { STOPWORDS } from './stopwords'
import { annualAmount } from './salary'
import { normalize } from './text'

export type Profile = { facts: string[]; filters: Filters }
export type Score = { score: number; reasons: string[] }

const DAY_MS = 86_400_000
const MAX_SKILL_POINTS = 60
const SKILL_CAP = 12
const TITLE_POINTS = 15
const MODE_POINTS = 10
const SALARY_POINTS = 10
const UNKNOWN_SALARY_POINTS = 5
const RECENT_POINTS = 5
const RECENT_DAYS = 7
const EXCLUDED_CAP = 20

export function tokenize(text: string): string[] {
  const seen = new Set<string>()
  for (const raw of normalize(text).split(/[^a-z0-9+#.]+/)) {
    const token = raw.replace(/^\.+|\.+$/g, '')
    if (token.length >= 3 && !STOPWORDS.has(token)) seen.add(token)
  }
  return [...seen]
}

// Puntaje de 0 a 100, local y determinista. Un modelo de IA puede afinarlo en fases siguientes.
export function scoreOffer(offer: OfferInput, profile: Profile, now: Date = new Date()): Score {
  const { filters } = profile
  const reasons: string[] = []
  let score = 0

  const terms = tokenize(profile.facts.join(' '))
  if (terms.length > 0) {
    const offerTokens = new Set(tokenize(`${offer.title} ${offer.description}`))
    const matched = terms.filter((t) => offerTokens.has(t)).length
    const denominator = Math.min(terms.length, SKILL_CAP)
    score += Math.round((MAX_SKILL_POINTS * Math.min(matched, denominator)) / denominator)
    reasons.push(`Coincide con ${matched} de tus ${terms.length} habilidades`)
  }

  const title = normalize(offer.title)
  const inTitle = filters.include.find((w) => w.trim() !== '' && title.includes(normalize(w.trim())))
  if (inTitle) {
    score += TITLE_POINTS
    reasons.push(`El cargo contiene "${inTitle}"`)
  }

  if (offer.mode && filters.modes.includes(offer.mode)) {
    score += MODE_POINTS
    reasons.push(`Modalidad que buscas: ${offer.mode}`)
  }

  const knownSalary = offer.salaryMin !== undefined || offer.salaryMax !== undefined
  if (!knownSalary) {
    score += UNKNOWN_SALARY_POINTS
    reasons.push('No publica salario')
  } else if (filters.minSalary === undefined) {
    score += UNKNOWN_SALARY_POINTS
  } else if (annualAmount(offer.salaryMax ?? offer.salaryMin ?? 0, offer.salaryPeriod) >= filters.minSalary) {
    score += SALARY_POINTS
    reasons.push('El salario cubre tu mínimo')
  }

  if (offer.postedAt && (now.getTime() - Date.parse(offer.postedAt)) / DAY_MS <= RECENT_DAYS) {
    score += RECENT_POINTS
    reasons.push(`Publicada en los últimos ${RECENT_DAYS} días`)
  }

  const hay = normalize(`${offer.title} ${offer.description}`)
  const banned = filters.exclude.find((w) => w.trim() !== '' && hay.includes(normalize(w.trim())))
  if (banned) {
    score = Math.min(score, EXCLUDED_CAP)
    reasons.push(`Contiene "${banned}", que excluiste`)
  }

  return { score: Math.max(0, Math.min(100, Math.round(score))), reasons }
}
