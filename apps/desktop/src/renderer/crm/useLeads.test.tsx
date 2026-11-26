import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { installRumbo, makeLead } from '../test-utils'
import { useLeads } from './useLeads'

describe('useLeads move', () => {
  it('rolls back only the failed lead and keeps other moves', async () => {
    installRumbo([makeLead({ id: 1 }), makeLead({ id: 2 })], {
      move: async (id, to) => {
        if (id === 1) throw new Error('falló')
        return makeLead({ id, stage: to })
      }
    })
    const { result } = renderHook(() => useLeads())
    await waitFor(() => expect(result.current.leads).toHaveLength(2))
    await act(async () => {
      await Promise.all([result.current.move(1, 'Enviada'), result.current.move(2, 'Vista')])
    })
    const stages = Object.fromEntries(result.current.leads.map((l) => [l.id, l.stage]))
    expect(stages).toEqual({ 1: 'Descubierta', 2: 'Vista' })
    expect(result.current.error).toBe('falló')
  })

  it('clears the error after a later successful move', async () => {
    let fail = true
    installRumbo([makeLead({ id: 1 })], {
      move: async (id, to) => {
        if (fail) throw new Error('falló')
        return makeLead({ id, stage: to })
      }
    })
    const { result } = renderHook(() => useLeads())
    await waitFor(() => expect(result.current.leads).toHaveLength(1))
    await act(async () => result.current.move(1, 'Enviada'))
    expect(result.current.error).toBe('falló')
    fail = false
    await act(async () => result.current.move(1, 'Enviada'))
    expect(result.current.error).toBeNull()
  })
})
