import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { SourceContext } from './types'

export const loadFixture = <T = any>(name: string): T => JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf8')) as T

// Responde con el fixture para el token "good" y con error 500 para "bad".
export function boardCtx(fixture: unknown, boards: string[]): SourceContext & { calls: string[] } {
  const calls: string[] = []
  return {
    calls,
    boards,
    now: new Date('2026-11-26T00:00:00Z'),
    minGapMs: 0,
    fetch: (async (url: string) => {
      calls.push(url)
      return url.includes('/bad') || url.includes('bad?') || url.endsWith('bad')
        ? new Response('boom', { status: 500 })
        : new Response(JSON.stringify(fixture), { status: 200 })
    }) as unknown as typeof fetch
  }
}
