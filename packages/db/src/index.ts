export { STAGES, type Stage } from './shared'

export { openDb, type Db } from './db'
export {
  createLead,
  getLead,
  listLeads,
  DuplicateLeadError,
  InvalidLeadError,
  normalizeUrl,
  type Lead,
  type NewLead,
  type LeadMode
} from './leads'
export { moveLead, addNote, getTimeline, type LeadEvent } from './events'
export { computeMetrics, type Metrics } from './metrics'
export { saveBaseCv, getBaseCv, type BaseCv, type Fact, type FactInput } from './cv'
export { getFilters, saveFilters, isOnboarded, completeOnboarding, getBoards, saveBoards, type Filters } from './settings'
export { DEFAULT_BOARDS, type Boards, type BoardSource } from './shared'
export type { OfferInput } from './shared'
export {
  upsertOffers,
  setOfferScore,
  listOffers,
  dismissOffer,
  promoteOffer,
  countNewOffers,
  type Offer,
  type OfferStatus
} from './offers'
