import type { RadarEvent } from '../../shared/api'
import { useCallback, useEffect, useRef, useState } from 'react'

export type SourceProgress = Omit<RadarEvent, 'source'>

export type UseRadar = {
  running: boolean
  progress: Record<string, SourceProgress>
  inserted: number | null
  error: string | null
  run: () => Promise<void>
}

export function useRadar(onFinished: () => void | Promise<void>): UseRadar {
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState<Record<string, SourceProgress>>({})
  const [inserted, setInserted] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const busy = useRef(false)
  const finished = useRef(onFinished)
  finished.current = onFinished

  useEffect(() => {
    const stop = window.rumbo.radar.onProgress(({ source, ...rest }) => setProgress((prev) => ({ ...prev, [source]: rest })))
    return stop
  }, [])

  const run = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    setRunning(true)
    setProgress({})
    setInserted(null)
    setError(null)
    try {
      const summary = await window.rumbo.radar.run()
      setInserted(summary.inserted)
      await finished.current()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      busy.current = false
      setRunning(false)
    }
  }, [])

  return { running, progress, inserted, error, run }
}
