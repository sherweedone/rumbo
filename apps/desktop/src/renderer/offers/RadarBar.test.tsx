import type { RadarEvent, RadarSummary } from '../../shared/api'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { installRumbo } from '../test-utils'
import { OffersPage } from './OffersPage'

function setup(run: () => Promise<RadarSummary> = async () => ({ perSource: {}, inserted: 0 })) {
  const api = installRumbo([])
  let emit: (e: RadarEvent) => void = () => {}
  api.radar.run = vi.fn(run)
  api.radar.onProgress = vi.fn((cb: (e: RadarEvent) => void) => {
    emit = cb
    return () => {}
  })
  return { api, emit: (e: RadarEvent) => act(() => emit(e)) }
}

describe('radar bar', () => {
  it('Buscar ahora calls radar.run and disables itself while running', async () => {
    let finish: (s: RadarSummary) => void = () => {}
    const { api } = setup(() => new Promise((r) => (finish = r)))
    render(<OffersPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Buscar ahora' }))
    const busy = await screen.findByRole('button', { name: /buscando/i })
    expect(busy).toBeDisabled()
    await userEvent.click(busy)
    expect(api.radar.run).toHaveBeenCalledTimes(1)
    await act(async () => finish({ perSource: {}, inserted: 0 }))
    expect(await screen.findByRole('button', { name: 'Buscar ahora' })).toBeEnabled()
  })

  it('shows per-source progress and a Spanish error for a failed source', async () => {
    let finish: (s: RadarSummary) => void = () => {}
    const { emit } = setup(() => new Promise((r) => (finish = r)))
    render(<OffersPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Buscar ahora' }))
    await emit({ source: 'getonbrd', state: 'start' })
    await emit({ source: 'lever', state: 'start' })
    await emit({ source: 'getonbrd', state: 'done', found: 12, kept: 5 })
    await emit({ source: 'lever', state: 'error', error: 'Error 503 al consultar api.lever.co' })
    const progress = screen.getByRole('list', { name: 'Progreso por fuente' })
    expect(within(progress).getByText(/GetOnBrd/)).toBeInTheDocument()
    expect(within(progress).getByText('12 encontradas, 5 conservadas')).toBeInTheDocument()
    expect(within(progress).getByText(/Error 503 al consultar api\.lever\.co/)).toBeInTheDocument()
    await act(async () => finish({ perSource: {}, inserted: 0 }))
  })

  it('after finishing shows how many new offers were found and reloads the list', async () => {
    const { api } = setup(async () => ({ perSource: {}, inserted: 3 }))
    render(<OffersPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Buscar ahora' }))
    expect(await screen.findByText('3 ofertas nuevas')).toBeInTheDocument()
    expect((api.offers.list as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThanOrEqual(2)
  })

  it('uses singular for one offer and a neutral text for none', async () => {
    setup(async () => ({ perSource: {}, inserted: 1 }))
    const { unmount } = render(<OffersPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Buscar ahora' }))
    expect(await screen.findByText('1 oferta nueva')).toBeInTheDocument()
    unmount()
    setup(async () => ({ perSource: {}, inserted: 0 }))
    render(<OffersPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Buscar ahora' }))
    expect(await screen.findByText('No hay ofertas nuevas')).toBeInTheDocument()
  })

  it('shows the error when the search cannot start', async () => {
    setup(async () => {
      throw new Error('Ya hay una búsqueda en curso')
    })
    render(<OffersPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Buscar ahora' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya hay una búsqueda en curso')
  })

  it('the empty state Buscar ofertas button runs the same search', async () => {
    const { api } = setup()
    render(<OffersPage />)
    await userEvent.click((await screen.findAllByRole('button', { name: 'Buscar ofertas' }))[0]!)
    await waitFor(() => expect(api.radar.run).toHaveBeenCalledTimes(1))
  })
})

describe('sources dialog', () => {
  it('lists the six sources and saves the boards textarea per source', async () => {
    const { api } = setup()
    render(<OffersPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Fuentes' }))
    const dialog = await screen.findByRole('dialog', { name: 'Fuentes de ofertas' })
    for (const label of ['GetOnBrd', 'Remote OK', 'We Work Remotely', 'Greenhouse', 'Lever', 'Ashby']) {
      expect(within(dialog).getAllByText(label).length).toBeGreaterThan(0)
    }
    const lever = await within(dialog).findByLabelText('Empresas de Lever')
    expect(lever).toHaveValue('palantir')
    await userEvent.clear(lever)
    await userEvent.type(lever, 'palantir, spotify{enter}acme')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }))
    await waitFor(() =>
      expect(api.settings.saveBoards).toHaveBeenCalledWith({ greenhouse: ['stripe'], lever: ['palantir', 'spotify', 'acme'], ashby: ['ashby'] })
    )
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Fuentes de ofertas' })).not.toBeInTheDocument())
  })

  it('Esc closes the sources dialog without saving', async () => {
    const { api } = setup()
    render(<OffersPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Fuentes' }))
    await screen.findByRole('dialog', { name: 'Fuentes de ofertas' })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Fuentes de ofertas' })).not.toBeInTheDocument())
    expect(api.settings.saveBoards).not.toHaveBeenCalled()
  })

  it('shows a readable error when saving fails and keeps the dialog open', async () => {
    const { api } = setup()
    api.settings.saveBoards = vi.fn(async () => {
      throw new Error('No se pudo guardar')
    })
    render(<OffersPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Fuentes' }))
    const dialog = await screen.findByRole('dialog', { name: 'Fuentes de ofertas' })
    await within(dialog).findByLabelText('Empresas de Lever')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('No se pudo guardar')
  })
})
