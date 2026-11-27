// Prueba manual contra las fuentes reales. No corre en `pnpm test`: usa la red.
import { ALL_SOURCES, DEFAULT_BOARDS } from '../src/index'

const KEYWORD = 'developer'
let failed = 0

for (const source of ALL_SOURCES) {
  const started = Date.now()
  try {
    const boards = source.needsBoards ? (DEFAULT_BOARDS[source.id as keyof typeof DEFAULT_BOARDS] ?? []) : []
    const jobs = await source.fetchJobs({ keywords: [KEYWORD], countries: [] }, { fetch, boards, now: new Date() })
    const first = jobs[0]
    console.log(`${source.label.padEnd(18)} ${String(jobs.length).padStart(4)} ofertas  ${((Date.now() - started) / 1000).toFixed(1)}s  ${first ? `${first.company} | ${first.title}` : ''}`)
    if (jobs.length === 0) failed++
  } catch (e) {
    failed++
    console.log(`${source.label.padEnd(18)} ERROR  ${e instanceof Error ? e.message : String(e)}`)
  }
}

process.exit(failed === 0 ? 0 : 1)
