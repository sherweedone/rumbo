import type { Lead, NewLead, Stage } from '@rumbo/db/shared'
import { useCallback, useEffect, useRef, useState } from 'react'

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
  const leadsRef = useRef(leads)
  leadsRef.current = leads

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
    const result = await window.rumbo.leads.create(input)
    if (!result.ok) throw new Error(result.message)
    setLeads((prev) => [result.lead, ...prev])
    return result.lead
  }, [])

  const move = useCallback(async (id: number, to: Stage) => {
    const previousStage = leadsRef.current.find((l) => l.id === id)?.stage
    setError(null)
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, stage: to } : l)))
    try {
      const updated = await window.rumbo.leads.move(id, to)
      setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)))
    } catch (e) {
      if (previousStage) setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, stage: previousStage } : l)))
      setError(message(e))
    }
  }, [])

  return { leads, loading, error, create, move, reload }
}
