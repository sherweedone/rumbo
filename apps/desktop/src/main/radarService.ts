import { getBoards, type Db } from '@rumbo/db'
import { runRadar, type RadarEvent, type RadarSummary } from '@rumbo/agents'
import type { JobSource } from '@rumbo/sources'

export type RadarServiceOptions = {
  sources: JobSource[]
  emit: (event: RadarEvent) => void
  onFinished?: () => void
  fetch?: typeof fetch
}

export function createRadarService(db: Db, opts: RadarServiceOptions): { run: () => Promise<RadarSummary> } {
  let running = false
  return {
    async run() {
      if (running) throw new Error('Ya hay una búsqueda en curso')
      running = true
      try {
        return await runRadar(db, {
          sources: opts.sources,
          boards: getBoards(db),
          onProgress: opts.emit,
          ...(opts.fetch && { fetch: opts.fetch })
        })
      } finally {
        running = false
        opts.onFinished?.()
      }
    }
  }
}
