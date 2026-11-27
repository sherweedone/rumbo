import { describe, expect, it } from 'vitest'
import { createLead, openDb, upsertOffers } from '@rumbo/db'
import { registerIpc } from './ipc'

type Handler = (event: unknown, ...args: unknown[]) => unknown

function fakeIpcMain() {
  const handlers = new Map<string, Handler>()
  return {
    handle: (channel: string, fn: Handler) => void handlers.set(channel, fn),
    invoke: (channel: string, ...args: unknown[]) => handlers.get(channel)?.({}, ...args)
  }
}

const lead = { company: 'Acme', title: 'Dev', url: 'https://x.test/1', source: 'getonbrd' }

describe('registerIpc', () => {
  it('routes leads.move to moveLead and returns the lead', () => {
    const db = openDb(':memory:')
    const created = createLead(db, lead)
    const ipc = fakeIpcMain()
    registerIpc(ipc, db)
    const moved = ipc.invoke('leads:move', created.id, 'Enviada') as { stage: string }
    expect(moved.stage).toBe('Enviada')
  })

  it('rejects an unknown stage', () => {
    const db = openDb(':memory:')
    const created = createLead(db, lead)
    const ipc = fakeIpcMain()
    registerIpc(ipc, db)
    expect(() => ipc.invoke('leads:move', created.id, 'Nope')).toThrow(/etapa/i)
  })

  it('leads.list returns created leads and metrics.get returns totals', () => {
    const db = openDb(':memory:')
    createLead(db, lead)
    const ipc = fakeIpcMain()
    registerIpc(ipc, db)
    expect(ipc.invoke('leads:list', {})).toHaveLength(1)
    expect((ipc.invoke('metrics:get') as { total: number }).total).toBe(1)
  })
})

describe('registerIpc cv', () => {
  it('cv.save then cv.get roundtrips', () => {
    const ipc = fakeIpcMain()
    registerIpc(ipc, openDb(':memory:'))
    ipc.invoke('cv:save', 'mi cv', [{ text: 'Hecho', enabled: true }])
    const cv = ipc.invoke('cv:get') as { text: string; facts: { text: string }[] }
    expect(cv.text).toBe('mi cv')
    expect(cv.facts[0]!.text).toBe('Hecho')
  })

  it('cv.save rejects invalid facts', () => {
    const ipc = fakeIpcMain()
    registerIpc(ipc, openDb(':memory:'))
    expect(() => ipc.invoke('cv:save', 'mi cv', 'no-array')).toThrow(/hechos/i)
  })

  it('cv.pick returns null when the dialog is cancelled', async () => {
    const ipc = fakeIpcMain()
    registerIpc(ipc, openDb(':memory:'), { pickFile: async () => null })
    expect(await ipc.invoke('cv:pick')).toBeNull()
  })

  it('cv.importPath returns an error result for a scanned pdf', async () => {
    const ipc = fakeIpcMain()
    registerIpc(ipc, openDb(':memory:'))
    const r = (await ipc.invoke('cv:importPath', new URL('./fixtures/scanned.pdf', import.meta.url).pathname)) as { ok: boolean; code: string }
    expect(r).toMatchObject({ ok: false, code: 'no-text' })
  })
})

describe('registerIpc settings', () => {
  it('settings.saveFilters normalizes and settings.getFilters returns it', () => {
    const ipc = fakeIpcMain()
    registerIpc(ipc, openDb(':memory:'))
    ipc.invoke('settings:saveFilters', { countries: [' Chile ', ''], modes: [], languages: [], include: [], exclude: [], blockedCompanies: [], easyApplyOnly: false })
    expect((ipc.invoke('settings:getFilters') as { countries: string[] }).countries).toEqual(['Chile'])
  })

  it('onboarding flag flips after completeOnboarding', () => {
    const ipc = fakeIpcMain()
    registerIpc(ipc, openDb(':memory:'))
    expect(ipc.invoke('settings:isOnboarded')).toBe(false)
    ipc.invoke('settings:completeOnboarding')
    expect(ipc.invoke('settings:isOnboarded')).toBe(true)
  })
})

describe('registerIpc leads.create result', () => {
  it('returns ok with the lead', () => {
    const ipc = fakeIpcMain()
    registerIpc(ipc, openDb(':memory:'))
    const r = ipc.invoke('leads:create', lead) as { ok: boolean; lead: { company: string } }
    expect(r.ok).toBe(true)
    expect(r.lead.company).toBe('Acme')
  })

  it('returns a readable duplicate result instead of throwing', () => {
    const ipc = fakeIpcMain()
    registerIpc(ipc, openDb(':memory:'))
    ipc.invoke('leads:create', lead)
    expect(ipc.invoke('leads:create', { ...lead, url: 'https://x.test/1/' })).toEqual({
      ok: false, code: 'duplicate', message: expect.stringMatching(/ya existe/i)
    })
  })

  it('returns an invalid result for a non-http url', () => {
    const ipc = fakeIpcMain()
    registerIpc(ipc, openDb(':memory:'))
    expect(ipc.invoke('leads:create', { ...lead, url: 'hola' })).toMatchObject({ ok: false, code: 'invalid' })
  })
})

describe('registerIpc offers and radar', () => {
  const offer = { source: 'a', externalId: '1', url: 'https://a.test/1', company: 'Acme', title: 'Dev', description: 'x' }

  it('offers:list returns stored offers and offers:promote returns the lead and notifies', async () => {
    const db = openDb(':memory:')
    upsertOffers(db, [offer])
    let changed = 0
    const ipc = fakeIpcMain()
    registerIpc(ipc, db, { onOffersChanged: () => changed++ })
    const [o] = ipc.invoke('offers:list', { status: 'new' }) as { id: number }[]
    const result = ipc.invoke('offers:promote', o!.id) as { ok: boolean; lead: { stage: string; company: string } }
    expect(result.ok).toBe(true)
    expect(result.lead).toMatchObject({ stage: 'Descubierta', company: 'Acme' })
    expect(changed).toBe(1)
  })

  it('offers:dismiss rejects an unknown id and validates the id type', () => {
    const ipc = fakeIpcMain()
    registerIpc(ipc, openDb(':memory:'))
    expect(ipc.invoke('offers:dismiss', 999)).toEqual({ ok: false, message: expect.stringMatching(/no existe/i) })
    expect(ipc.invoke('offers:dismiss', 'x')).toEqual({ ok: false, message: expect.stringMatching(/id/i) })
    expect(ipc.invoke('offers:promote', 999)).toEqual({ ok: false, message: expect.stringMatching(/no existe/i) })
  })

  it('radar:run delegates to the radar dependency and fails clearly without one', async () => {
    const ipc = fakeIpcMain()
    registerIpc(ipc, openDb(':memory:'), { radar: { run: async () => ({ perSource: {}, inserted: 4 }) } })
    expect(await ipc.invoke('radar:run')).toEqual({ perSource: {}, inserted: 4 })
    const bare = fakeIpcMain()
    registerIpc(bare, openDb(':memory:'))
    await expect(bare.invoke('radar:run')).rejects.toThrow(/no está disponible/i)
  })

  it('settings boards roundtrip through ipc', () => {
    const ipc = fakeIpcMain()
    registerIpc(ipc, openDb(':memory:'))
    ipc.invoke('settings:saveBoards', { greenhouse: ['gitlab'], lever: [], ashby: [] })
    expect((ipc.invoke('settings:getBoards') as { greenhouse: string[] }).greenhouse).toEqual(['gitlab'])
  })
})
