import { vi } from 'vitest'
import type { Lead, LeadEvent, Metrics, Stage } from '@rumbo/db/shared'
import type { RumboApi } from '../shared/api'

export function makeLead(over: Partial<Lead> = {}): Lead {
  const id = over.id ?? 1
  return {
    id,
    company: `Empresa ${id}`,
    title: 'Desarrolladora',
    url: `https://x.test/${id}`,
    source: 'getonbrd',
    stage: 'Descubierta',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...over
  }
}

export function installRumbo(
  leads: Lead[] = [],
  over: Partial<RumboApi['leads']> = {},
  cvOver: Partial<RumboApi['cv']> = {}
) {
  const store = [...leads]
  const events: Record<number, LeadEvent[]> = {}
  const api: RumboApi = {
    leads: {
      list: vi.fn(async () => [...store]),
      create: vi.fn(async (input) => {
        const lead = makeLead({ ...input, id: store.length + 1 })
        store.push(lead)
        return { ok: true as const, lead }
      }),
      move: vi.fn(async (id: number, to: Stage) => {
        const i = store.findIndex((l) => l.id === id)
        const next = { ...store[i]!, stage: to }
        store[i] = next
        return next
      }),
      addNote: vi.fn(async (id: number, text: string) => {
        const ev: LeadEvent = { id: Date.now(), leadId: id, kind: 'note', text, at: new Date().toISOString() }
        events[id] = [...(events[id] ?? []), ev]
        return ev
      }),
      timeline: vi.fn(async (id: number) => events[id] ?? []),
      ...over
    },
    metrics: { get: vi.fn(async () => ({ total: store.length }) as unknown as Metrics) },
    cv: {
      pick: vi.fn(async () => null),
      importFile: vi.fn(async () => ({ ok: true as const, text: 'texto', facts: [] })),
      get: vi.fn(async () => undefined),
      save: vi.fn(async () => ({ id: 1 })),
      ...cvOver
    },
    settings: {
      getFilters: vi.fn(async () => ({ countries: [], modes: [], languages: [], include: [], exclude: [], blockedCompanies: [], easyApplyOnly: false })),
      saveFilters: vi.fn(async (f) => f),
      isOnboarded: vi.fn(async () => true),
      completeOnboarding: vi.fn(async () => undefined),
      getBoards: vi.fn(async () => ({ greenhouse: ['stripe'], lever: ['palantir'], ashby: ['ashby'] })),
      saveBoards: vi.fn(async (b) => b)
    },
    offers: {
      list: vi.fn(async () => []),
      dismiss: vi.fn(async () => ({ ok: true as const })),
      promote: vi.fn(async (id: number) => ({ ok: true as const, lead: makeLead({ id }) }))
    },
    radar: {
      run: vi.fn(async () => ({ perSource: {}, inserted: 0 })),
      onProgress: vi.fn(() => () => {})
    }
  }
  window.rumbo = api
  return api
}
