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
