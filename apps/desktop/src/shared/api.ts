import type { BaseCv, FactInput, Filters, Lead, LeadEvent, Metrics, NewLead, Stage } from '@rumbo/db/shared'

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
  settingsCompleteOnboarding: 'settings:completeOnboarding'
} as const

export type ImportResult =
  | { ok: true; text: string; facts: string[] }
  | { ok: false; code: 'no-text' | 'unsupported' | 'too-large' | 'read'; message: string }

export type CreateLeadResult =
  | { ok: true; lead: Lead }
  | { ok: false; code: 'duplicate' | 'invalid'; message: string }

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
  }
}

declare global {
  interface Window {
    rumbo: RumboApi
  }
}
