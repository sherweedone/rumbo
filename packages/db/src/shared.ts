// Parte sin dependencias nativas. Es la única entrada de @rumbo/db que puede usar el renderer.
export const STAGES = [
  'Descubierta',
  'Preparada',
  'Enviada',
  'Vista',
  'Respuesta',
  'Entrevista',
  'Oferta',
  'Contratado',
  'Rechazada',
  'Sin respuesta'
] as const

export type Stage = (typeof STAGES)[number]

export type { Lead, NewLead, LeadMode } from './leads'
export type { LeadEvent } from './events'
export type { Metrics } from './metrics'
export type { BaseCv, Fact, FactInput } from './cv'
export type { Filters } from './settings'
export type { Offer, OfferStatus } from './offers'

export type OfferInput = {
  source: string
  externalId: string
  url: string
  applyUrl?: string
  company: string
  title: string
  description: string
  location?: string
  country?: string
  mode?: import('./leads').LeadMode
  salaryMin?: number
  salaryMax?: number
  currency?: string
  salaryPeriod?: 'month' | 'year'
  postedAt?: string
  attribution?: string
}

export type BoardSource = 'greenhouse' | 'lever' | 'ashby'
export type Boards = Record<BoardSource, string[]>

// Empresas de ejemplo verificadas. El usuario añade las suyas.
export const DEFAULT_BOARDS: Boards = { greenhouse: ['stripe'], lever: ['palantir'], ashby: ['ashby'] }
