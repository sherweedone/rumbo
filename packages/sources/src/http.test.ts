import { describe, expect, it, vi } from 'vitest'
import { USER_AGENT, createHttp } from './http'

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 })

describe('createHttp', () => {
  it('getJson sends the Rumbo user agent', async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => ok({ a: 1 }))
    const http = createHttp(fetchMock as unknown as typeof fetch, { minGapMs: 0 })
    expect(await http.getJson('https://x.test/a')).toEqual({ a: 1 })
    const init = fetchMock.mock.calls[0]![1] as RequestInit
    expect((init.headers as Record<string, string>)['User-Agent']).toBe(USER_AGENT)
    expect(USER_AGENT).toMatch(/^Rumbo\/0\.2/)
  })

  it('getJson throws a readable error on non-200', async () => {
    const http = createHttp((async () => new Response('no', { status: 503 })) as typeof fetch, { minGapMs: 0 })
    await expect(http.getJson('https://x.test/a')).rejects.toThrow(/503.*x\.test/)
  })

  it('getJson throws a readable error on invalid json', async () => {
    const http = createHttp((async () => new Response('<html>', { status: 200 })) as typeof fetch, { minGapMs: 0 })
    await expect(http.getJson('https://x.test/a')).rejects.toThrow(/respuesta no válida/i)
  })

  it('waits at least minGapMs between calls to the same host', async () => {
    const times: number[] = []
    const http = createHttp((async () => (times.push(Date.now()), ok({}))) as typeof fetch, { minGapMs: 60 })
    await http.getJson('https://x.test/1')
    await http.getJson('https://x.test/2')
    expect(times[1]! - times[0]!).toBeGreaterThanOrEqual(55)
  })

  it('does not wait between different hosts', async () => {
    const times: number[] = []
    const http = createHttp((async () => (times.push(Date.now()), ok({}))) as typeof fetch, { minGapMs: 200 })
    await http.getJson('https://a.test/1')
    await http.getJson('https://b.test/1')
    expect(times[1]! - times[0]!).toBeLessThan(100)
  })

  it('aborts after timeoutMs with a Spanish message', async () => {
    const hang = ((_u: string, init: RequestInit) =>
      new Promise((_r, reject) => init.signal?.addEventListener('abort', () => reject(new DOMException('x', 'AbortError'))))) as unknown as typeof fetch
    const http = createHttp(hang, { minGapMs: 0, timeoutMs: 20 })
    await expect(http.getText('https://slow.test/')).rejects.toThrow(/tiempo de espera/i)
  })

  it('aborts when the server sends headers and then hangs on the body', async () => {
    const hang = ((_u: string, init: RequestInit) => {
      const body = new ReadableStream({
        start(controller) {
          init.signal?.addEventListener('abort', () => controller.error(new DOMException('x', 'AbortError')))
        }
      })
      return Promise.resolve(new Response(body, { status: 200 }))
    }) as unknown as typeof fetch
    const http = createHttp(hang, { minGapMs: 0, timeoutMs: 30 })
    await expect(http.getJson('https://slow.test/a')).rejects.toThrow(/tiempo de espera/i)
    await expect(http.getText('https://slow.test/b')).rejects.toThrow(/tiempo de espera/i)
  })
})
