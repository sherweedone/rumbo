import { describe, expect, it } from 'vitest'
import { createLead, openDb } from '@rumbo/db'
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
