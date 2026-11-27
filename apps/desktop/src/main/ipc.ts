import {
  STAGES,
  addNote,
  completeOnboarding,
  countNewOffers,
  dismissOffer,
  getBoards,
  listOffers,
  promoteOffer,
  saveBoards,
  computeMetrics,
  createLead,
  DuplicateLeadError,
  InvalidLeadError,
  getBaseCv,
  getFilters,
  isOnboarded,
  getTimeline,
  listLeads,
  moveLead,
  saveBaseCv,
  saveFilters,
  type Db,
  type FactInput,
  type Boards,
  type Filters,
  type NewLead,
  type Stage
} from '@rumbo/db'
import { CHANNELS, type ActionResult, type CreateLeadResult, type PromoteResult, type LeadFilter, type OfferFilter, type RadarSummary } from '../shared/api'
import { importCv } from './cvImport'

export type IpcMainLike = {
  handle: (channel: string, listener: (event: unknown, ...args: any[]) => unknown) => void
}

function asStage(value: unknown): Stage {
  if (typeof value === 'string' && (STAGES as readonly string[]).includes(value)) return value as Stage
  throw new Error(`Etapa no válida: ${String(value)}`)
}

function asId(value: unknown): number {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) return value
  throw new Error('Id de lead no válido')
}

function asText(value: unknown): string {
  if (typeof value === 'string' && value.trim().length > 0) return value.trim()
  throw new Error('El texto no puede estar vacío')
}

export type IpcDeps = {
  pickFile?: () => Promise<string | null>
  radar?: { run: () => Promise<RadarSummary> }
  onOffersChanged?: () => void
}

function asFacts(value: unknown): FactInput[] {
  if (!Array.isArray(value)) throw new Error('Los hechos deben ser una lista')
  return value.map((f) => ({ text: asText((f as FactInput)?.text), enabled: (f as FactInput)?.enabled !== false }))
}

export function registerIpc(ipc: IpcMainLike, db: Db, deps: IpcDeps = {}): void {
  ipc.handle(CHANNELS.leadsList, (_e, filter?: LeadFilter) =>
    listLeads(db, {
      ...(filter?.stage !== undefined && { stage: asStage(filter.stage) }),
      ...(filter?.query !== undefined && { query: String(filter.query) })
    })
  )
  ipc.handle(CHANNELS.leadsCreate, (_e, input: NewLead): CreateLeadResult => {
    const clean: NewLead = {
      ...input,
      company: asText(input?.company),
      title: asText(input?.title),
      url: asText(input?.url),
      source: asText(input?.source)
    }
    try {
      return { ok: true, lead: createLead(db, clean) }
    } catch (e) {
      if (e instanceof DuplicateLeadError) return { ok: false, code: 'duplicate', message: e.message }
      if (e instanceof InvalidLeadError) return { ok: false, code: 'invalid', message: e.message }
      throw e
    }
  })
  ipc.handle(CHANNELS.leadsMove, (_e, id: unknown, to: unknown) => moveLead(db, asId(id), asStage(to)))
  ipc.handle(CHANNELS.leadsAddNote, (_e, id: unknown, text: unknown) => addNote(db, asId(id), asText(text)))
  ipc.handle(CHANNELS.leadsTimeline, (_e, id: unknown) => getTimeline(db, asId(id)))
  ipc.handle(CHANNELS.metricsGet, () => computeMetrics(db))
  ipc.handle(CHANNELS.cvPick, async () => {
    const path = await deps.pickFile?.()
    return path ? importCv(path) : null
  })
  ipc.handle(CHANNELS.cvImportPath, (_e, path: unknown) => importCv(asText(path)))
  ipc.handle(CHANNELS.cvGet, () => getBaseCv(db))
  ipc.handle(CHANNELS.cvSave, (_e, text: unknown, facts: unknown) => saveBaseCv(db, asText(text), asFacts(facts)))
  ipc.handle(CHANNELS.settingsGetFilters, () => getFilters(db))
  ipc.handle(CHANNELS.settingsSaveFilters, (_e, f: Filters) => saveFilters(db, f))
  ipc.handle(CHANNELS.settingsIsOnboarded, () => isOnboarded(db))
  ipc.handle(CHANNELS.settingsCompleteOnboarding, () => completeOnboarding(db))
  ipc.handle(CHANNELS.settingsGetBoards, () => getBoards(db))
  ipc.handle(CHANNELS.settingsSaveBoards, (_e, b: Boards) => saveBoards(db, b))
  ipc.handle(CHANNELS.offersList, (_e, filter?: OfferFilter) => listOffers(db, filter ?? {}))
  // Los errores se devuelven como resultado: Electron envuelve las excepciones con texto técnico ilegible.
  ipc.handle(CHANNELS.offersDismiss, (_e, id: unknown): ActionResult => {
    try {
      dismissOffer(db, asId(id))
      deps.onOffersChanged?.()
      return { ok: true }
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : String(e) }
    }
  })
  ipc.handle(CHANNELS.offersPromote, (_e, id: unknown): PromoteResult => {
    try {
      const lead = promoteOffer(db, asId(id))
      deps.onOffersChanged?.()
      return { ok: true, lead }
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : String(e) }
    }
  })
  ipc.handle(CHANNELS.radarRun, async () => {
    if (!deps.radar) throw new Error('La búsqueda no está disponible')
    return deps.radar.run()
  })
}
