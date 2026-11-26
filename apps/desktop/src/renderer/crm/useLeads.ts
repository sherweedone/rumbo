import type { Lead, NewLead, Stage } from '@rumbo/db/shared'
import { useCallback, useEffect, useState } from 'react'

export type UseLeads = {
  leads: Lead[]
  loading: boolean
  error: string | null
  create: (input: NewLead) => Promise<Lead>
  move: (id: number, to: Stage) => Promise<void>
  reload: () => Promise<void>
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

export function useLeads(): UseLeads {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      setLeads(await window.rumbo.leads.list())
      setError(null)
    } catch (e) {
      setError(message(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const create = useCallback(async (input: NewLead) => {
    const lead = await window.rumbo.leads.create(input)
    setLeads((prev) => [lead, ...prev])
    return lead
  }, [])

  const move = useCallback(async (id: number, to: Stage) => {
    let previous: Lead[] = []
    setLeads((prev) => {
      previous = prev
      return prev.map((l) => (l.id === id ? { ...l, stage: to } : l))
    })
    try {
      const updated = await window.rumbo.leads.move(id, to)
      setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)))
    } catch (e) {
      setLeads(previous)
      setError(message(e))
    }
  }, [])

  return { leads, loading, error, create, move, reload }
}
