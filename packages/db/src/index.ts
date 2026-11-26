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

export { openDb, type Db } from './db'
export {
  createLead,
  getLead,
  listLeads,
  DuplicateLeadError,
  type Lead,
  type NewLead,
  type LeadMode
} from './leads'
export { moveLead, addNote, getTimeline, type LeadEvent } from './events'
export { computeMetrics, type Metrics } from './metrics'
export { saveBaseCv, getBaseCv, type BaseCv, type Fact, type FactInput } from './cv'
export { getFilters, saveFilters, isOnboarded, completeOnboarding, type Filters } from './settings'
