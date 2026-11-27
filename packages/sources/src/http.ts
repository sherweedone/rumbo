export const USER_AGENT = 'Rumbo/0.2 (+https://github.com/sherweedone/rumbo)'

export type Http = {
  getJson: <T>(url: string) => Promise<T>
  getText: (url: string) => Promise<string>
}

export function createHttp(fetchImpl: typeof fetch, opts: { minGapMs?: number; timeoutMs?: number } = {}): Http {
  const minGapMs = opts.minGapMs ?? 1000
  const timeoutMs = opts.timeoutMs ?? 15_000
  const lastCall = new Map<string, number>()

  async function throttle(host: string): Promise<void> {
    const wait = (lastCall.get(host) ?? 0) + minGapMs - Date.now()
    // Se reserva el turno antes de esperar, así las llamadas concurrentes al mismo host se escalonan.
    lastCall.set(host, Math.max(Date.now(), (lastCall.get(host) ?? 0) + minGapMs))
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  }

  async function request<T>(url: string, read: (res: Response) => Promise<T>): Promise<T> {
    const host = new URL(url).host
    await throttle(host)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const res = await fetchImpl(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json, text/xml, */*' }, signal: controller.signal })
      if (!res.ok) throw new Error(`Error ${res.status} al consultar ${host}`)
      // El cuerpo se lee con el temporizador activo: un servidor que se cuelga a media respuesta también se corta.
      return await read(res)
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') throw new Error(`Tiempo de espera agotado al consultar ${host}`)
      throw e
    } finally {
      clearTimeout(timer)
    }
  }

  return {
    getJson<T>(url: string): Promise<T> {
      return request(url, async (res) => {
        try {
          return (await res.json()) as T
        } catch (e) {
          if (e instanceof Error && e.name === 'AbortError') throw e
          throw new Error(`Respuesta no válida de ${new URL(url).host}`)
        }
      })
    },
    getText(url: string): Promise<string> {
      return request(url, (res) => res.text())
    }
  }
}
