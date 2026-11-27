import type { Offer } from '@rumbo/db/shared'
import { useCallback, useEffect, useRef, useState } from 'react'

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

export type UseOffers = {
  offers: Offer[]
  loading: boolean
  error: string | null
  reload: () => Promise<void>
  promote: (id: number) => Promise<boolean>
  dismiss: (id: number) => Promise<boolean>
}

export function useOffers(): UseOffers {
  const [offers, setOffers] = useState<Offer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const alive = useRef(true)

  const reload = useCallback(async () => {
    try {
      const list = await window.rumbo.offers.list({ status: 'new' })
      if (alive.current) {
        setOffers(list)
        setError(null)
      }
    } catch (e) {
      if (alive.current) setError(message(e))
    } finally {
      if (alive.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    alive.current = true
    void reload()
    return () => {
      alive.current = false
    }
  }, [reload])

  // Devuelve true solo si la acción salió bien. Si falla, la oferta se queda en la lista y se muestra el motivo.
  const act = useCallback(async (run: () => Promise<{ ok: boolean; message?: string }>, id: number): Promise<boolean> => {
    setError(null)
    try {
      const result = await run()
      if (!result.ok) {
        setError(result.message ?? 'No se pudo completar la acción')
        return false
      }
      setOffers((prev) => prev.filter((o) => o.id !== id))
      return true
    } catch (e) {
      setError(message(e))
      return false
    }
  }, [])

  const promote = useCallback((id: number) => act(() => window.rumbo.offers.promote(id), id), [act])
  const dismiss = useCallback((id: number) => act(() => window.rumbo.offers.dismiss(id), id), [act])

  return { offers, loading, error, reload, promote, dismiss }
}
