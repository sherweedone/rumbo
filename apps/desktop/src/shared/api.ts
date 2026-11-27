import type { Boards, Offer, OfferStatus, BaseCv, FactInput, Filters, Lead, LeadEvent, Metrics, NewLead, Stage } from '@rumbo/db/shared'

export const CHANNELS = {
  leadsList: 'leads:list',
  leadsCreate: 'leads:create',
  leadsMove: 'leads:move',
  leadsAddNote: 'leads:addNote',
  leadsTimeline: 'leads:timeline',
  metricsGet: 'metrics:get',
  cvPick: 'cv:pick',
  cvImportPath: 'cv:importPath',
  cvGet: 'cv:get',
  cvSave: 'cv:save',
  settingsGetFilters: 'settings:getFilters',
  settingsSaveFilters: 'settings:saveFilters',
  settingsIsOnboarded: 'settings:isOnboarded',
  settingsCompleteOnboarding: 'settings:completeOnboarding',
  settingsGetBoards: 'settings:getBoards',
  settingsSaveBoards: 'settings:saveBoards',
  offersList: 'offers:list',
  offersDismiss: 'offers:dismiss',
  offersPromote: 'offers:promote',
  radarRun: 'radar:run',
  radarProgress: 'radar:progress'
} as const

export type ImportResult =
  | { ok: true; text: string; facts: string[] }
  | { ok: false; code: 'no-text' | 'unsupported' | 'too-large' | 'read'; message: string }

export type CreateLeadResult =
  | { ok: true; lead: Lead }
  | { ok: false; code: 'duplicate' | 'invalid'; message: string }

export type PromoteResult = { ok: true; lead: Lead } | { ok: false; message: string }
export type ActionResult = { ok: true } | { ok: false; message: string }

export type OfferFilter = { status?: OfferStatus; minScore?: number; query?: string; source?: string }
export type RadarEvent = { source: string; state: 'start' | 'done' | 'error'; found?: number; kept?: number; error?: string }
export type RadarSummary = { perSource: Record<string, { found: number; kept: number; error?: string }>; inserted: number }

export type LeadFilter = { stage?: Stage; query?: string }

export type RumboApi = {
  leads: {
    list: (filter?: LeadFilter) => Promise<Lead[]>
    create: (input: NewLead) => Promise<CreateLeadResult>
    move: (id: number, to: Stage) => Promise<Lead>
    addNote: (id: number, text: string) => Promise<LeadEvent>
    timeline: (id: number) => Promise<LeadEvent[]>
  }
  metrics: { get: () => Promise<Metrics> }
  cv: {
    pick: () => Promise<ImportResult | null>
    importFile: (file: File) => Promise<ImportResult>
    get: () => Promise<BaseCv | undefined>
    save: (text: string, facts: FactInput[]) => Promise<{ id: number }>
  }
  settings: {
    getFilters: () => Promise<Filters>
    saveFilters: (f: Filters) => Promise<Filters>
    isOnboarded: () => Promise<boolean>
    completeOnboarding: () => Promise<void>
    getBoards: () => Promise<Boards>
    saveBoards: (b: Boards) => Promise<Boards>
  }
  offers: {
    list: (filter?: OfferFilter) => Promise<Offer[]>
    dismiss: (id: number) => Promise<ActionResult>
    promote: (id: number) => Promise<PromoteResult>
  }
  radar: {
    run: () => Promise<RadarSummary>
    onProgress: (callback: (event: RadarEvent) => void) => () => void
  }
}

declare global {
  interface Window {
    rumbo: RumboApi
  }
}
