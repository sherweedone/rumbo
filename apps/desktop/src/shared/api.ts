import type { BaseCv, FactInput, Lead, LeadEvent, Metrics, NewLead, Stage } from '@rumbo/db'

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
  cvSave: 'cv:save'
} as const

export type ImportResult =
  | { ok: true; text: string; facts: string[] }
  | { ok: false; code: 'no-text' | 'unsupported' | 'read'; message: string }

export type LeadFilter = { stage?: Stage; query?: string }

export type RumboApi = {
  leads: {
    list: (filter?: LeadFilter) => Promise<Lead[]>
    create: (input: NewLead) => Promise<Lead>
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
}

declare global {
  interface Window {
    rumbo: RumboApi
  }
}
