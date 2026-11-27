import { listOffers, openDb, type OfferInput } from '@rumbo/db'
import type { JobSource } from '@rumbo/sources'
import { describe, expect, it, vi } from 'vitest'
import { createRadarService } from './radarService'

const job: OfferInput = { source: 'a', externalId: '1', url: 'https://a.test/1', company: 'Acme', title: 'Dev', description: 'x' }
const source = (delayMs = 0): JobSource => ({
  id: 'a', label: 'A', needsBoards: false,
  fetchJobs: async () => (delayMs ? new Promise((r) => setTimeout(() => r([job]), delayMs)) : [job])
})

describe('createRadarService', () => {
  it('run returns the summary and stores offers', async () => {
    const db = openDb(':memory:')
    const service = createRadarService(db, { sources: [source()], emit: () => {} })
    const summary = await service.run()
    expect(summary.inserted).toBe(1)
    expect(listOffers(db)).toHaveLength(1)
  })

  it('rejects a second concurrent run with a Spanish message and allows another after finishing', async () => {
    const service = createRadarService(openDb(':memory:'), { sources: [source(40)], emit: () => {} })
    const first = service.run()
    await expect(service.run()).rejects.toThrow('Ya hay una búsqueda en curso')
    await first
    await expect(service.run()).resolves.toBeDefined()
  })

  it('forwards progress events and calls onFinished once per run', async () => {
    const emit = vi.fn()
    const onFinished = vi.fn()
    const service = createRadarService(openDb(':memory:'), { sources: [source()], emit, onFinished })
    await service.run()
    expect(emit.mock.calls.map((c) => c[0].state)).toEqual(['start', 'done'])
    expect(onFinished).toHaveBeenCalledTimes(1)
  })

  it('uses the saved boards for sources that need them', async () => {
    const db = openDb(':memory:')
    const lever: JobSource = { id: 'lever', label: 'Lever', needsBoards: true, fetchJobs: vi.fn(async () => []) }
    await createRadarService(db, { sources: [lever], emit: () => {} }).run()
    expect((lever.fetchJobs as ReturnType<typeof vi.fn>).mock.calls[0]![1].boards).toEqual(['palantir'])
  })
})
