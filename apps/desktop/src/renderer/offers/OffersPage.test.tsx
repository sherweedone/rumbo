import type { Offer } from '@rumbo/db/shared'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { installRumbo } from '../test-utils'
import { OffersPage } from './OffersPage'

const offer = (id: number, over: Partial<Offer> = {}): Offer => ({
  id, source: 'getonbrd', externalId: `e${id}`, url: `https://x.test/${id}`, company: `Empresa ${id}`, title: `Cargo ${id}`,
  description: `Descripción de la oferta ${id}`, fetchedAt: '2026-11-25T00:00:00.000Z', reasons: [`Razón ${id}`], status: 'new', score: 50 + id, ...over
})

const listbox = () => within(screen.getByRole('listbox', { name: 'Ofertas' }))
const rows = async () => within(await screen.findByRole('listbox', { name: 'Ofertas' })).getAllByRole('option')

function setup(offers: Offer[]) {
  const api = installRumbo([])
  let current = [...offers]
  api.offers.list = vi.fn(async () => [...current]) as typeof api.offers.list
  api.offers.promote = vi.fn(async (id: number) => {
    current = current.filter((o) => o.id !== id)
    return { ok: true as const, lead: { id, company: 'x' } as never }
  })
  api.offers.dismiss = vi.fn(async (id: number) => {
    current = current.filter((o) => o.id !== id)
    return { ok: true as const }
  })
  return api
}

describe('OffersPage', () => {
  it('shows the empty state with a Buscar ofertas button', async () => {
    setup([])
    render(<OffersPage />)
    expect(await screen.findByText('Aún no hay ofertas')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Buscar ofertas' }).length).toBeGreaterThan(0)
  })

  it('lists offers in the order given and shows the score', async () => {
    setup([offer(2, { score: 91 }), offer(1, { score: 52 })])
    render(<OffersPage />)
    const items = await rows()
    expect(items[0]).toHaveTextContent('Cargo 2')
    expect(items[0]).toHaveTextContent('91')
    expect(items[1]).toHaveTextContent('Cargo 1')
  })

  it('selecting an offer shows description, reasons and the original link', async () => {
    setup([offer(1), offer(2)])
    render(<OffersPage />)
    await userEvent.click((await rows())[1]!)
    const preview = screen.getByRole('region', { name: /vista previa/i })
    expect(within(preview).getByText('Descripción de la oferta 2')).toBeInTheDocument()
    expect(within(preview).getByText('Razón 2')).toBeInTheDocument()
    expect(within(preview).getByRole('link', { name: /oferta original/i })).toHaveAttribute('href', 'https://x.test/2')
  })

  it('Preparar calls offers.promote and removes the offer from the list', async () => {
    const api = setup([offer(1), offer(2)])
    render(<OffersPage />)
    await userEvent.click((await rows())[0]!)
    await userEvent.click(screen.getByRole('button', { name: 'Preparar' }))
    await waitFor(() => expect(api.offers.promote).toHaveBeenCalledWith(1))
    await waitFor(() => expect(listbox().queryByText('Cargo 1')).not.toBeInTheDocument())
    expect(listbox().getByText('Cargo 2')).toBeInTheDocument()
  })

  it('Descartar calls offers.dismiss and removes it', async () => {
    const api = setup([offer(1)])
    render(<OffersPage />)
    await userEvent.click((await rows())[0]!)
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    await waitFor(() => expect(api.offers.dismiss).toHaveBeenCalledWith(1))
    expect(await screen.findByText('Aún no hay ofertas')).toBeInTheDocument()
  })

  it('J and K move the selection and P prepares the selected offer', async () => {
    const api = setup([offer(1), offer(2), offer(3)])
    render(<OffersPage />)
    await rows()
    fireEvent.keyDown(window, { key: 'j' })
    fireEvent.keyDown(window, { key: 'j' })
    fireEvent.keyDown(window, { key: 'k' })
    fireEvent.keyDown(window, { key: 'p' })
    await waitFor(() => expect(api.offers.promote).toHaveBeenCalledWith(2))
  })

  it('X dismisses the selected offer', async () => {
    const api = setup([offer(1), offer(2)])
    render(<OffersPage />)
    await rows()
    fireEvent.keyDown(window, { key: 'x' })
    await waitFor(() => expect(api.offers.dismiss).toHaveBeenCalledWith(1))
  })

  it('shortcuts are ignored while typing in a field', async () => {
    const api = setup([offer(1)])
    render(<OffersPage />)
    await rows()
    await userEvent.type(screen.getByRole('searchbox'), 'px')
    expect(api.offers.promote).not.toHaveBeenCalled()
    expect(api.offers.dismiss).not.toHaveBeenCalled()
  })

  it('an offer from remoteok shows "vía Remote OK" with a link to remoteok.com', async () => {
    setup([offer(1, { source: 'remoteok', attribution: 'Remote OK', url: 'https://remoteok.com/remote-jobs/1' })])
    render(<OffersPage />)
    await userEvent.click((await rows())[0]!)
    const link = screen.getByRole('link', { name: /vía Remote OK/ })
    expect(link).toHaveAttribute('href', 'https://remoteok.com/remote-jobs/1')
  })

  it('min score filter hides lower scores', async () => {
    setup([offer(1, { score: 40 }), offer(2, { score: 90 })])
    render(<OffersPage />)
    await rows()
    fireEvent.change(screen.getByLabelText('Puntaje mínimo'), { target: { value: '60' } })
    expect(listbox().queryByText('Cargo 1')).not.toBeInTheDocument()
    expect(listbox().getByText('Cargo 2')).toBeInTheDocument()
  })

  it('source filter and search narrow the list', async () => {
    setup([offer(1, { source: 'lever' }), offer(2, { source: 'ashby', company: 'Zeta' })])
    render(<OffersPage />)
    await rows()
    await userEvent.selectOptions(screen.getByLabelText('Fuente'), 'ashby')
    expect(listbox().queryByText('Cargo 1')).not.toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText('Fuente'), '')
    await userEvent.type(screen.getByRole('searchbox'), 'zeta')
    expect(listbox().queryByText('Cargo 1')).not.toBeInTheDocument()
    expect(listbox().getByText('Cargo 2')).toBeInTheDocument()
  })

  it('shows an offer without score or salary without breaking', async () => {
    const { score: _s, ...bare } = offer(1)
    setup([bare as Offer])
    render(<OffersPage />)
    await rows()
    expect(listbox().getByText('Cargo 1')).toBeInTheDocument()
  })

  it('shows a readable error and keeps the offer when preparing fails', async () => {
    const api = setup([offer(1)])
    api.offers.promote = vi.fn(async () => ({ ok: false as const, message: 'El enlace no es una URL válida.' }))
    render(<OffersPage />)
    await userEvent.click((await rows())[0]!)
    await userEvent.click(screen.getByRole('button', { name: 'Preparar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('El enlace no es una URL válida.')
    expect(listbox().getByText('Cargo 1')).toBeInTheDocument()
  })

  it('shortcuts do nothing while the sources dialog is open', async () => {
    const api = setup([offer(1)])
    render(<OffersPage />)
    await rows()
    await userEvent.click(screen.getByRole('button', { name: 'Fuentes' }))
    await screen.findByRole('dialog', { name: 'Fuentes de ofertas' })
    fireEvent.keyDown(window, { key: 'x' })
    fireEvent.keyDown(window, { key: 'p' })
    expect(api.offers.dismiss).not.toHaveBeenCalled()
    expect(api.offers.promote).not.toHaveBeenCalled()
  })

  it('a held key (repeat) does not dismiss offers in a chain', async () => {
    const api = setup([offer(1), offer(2), offer(3)])
    render(<OffersPage />)
    await rows()
    fireEvent.keyDown(window, { key: 'x', repeat: true })
    fireEvent.keyDown(window, { key: 'x', repeat: true })
    expect(api.offers.dismiss).not.toHaveBeenCalled()
  })

  it('does not advance the selection when the action fails', async () => {
    const api = setup([offer(1), offer(2)])
    api.offers.dismiss = vi.fn(async () => ({ ok: false as const, message: 'falló' }))
    render(<OffersPage />)
    await rows()
    fireEvent.keyDown(window, { key: 'x' })
    await screen.findByRole('alert')
    expect(screen.getByRole('region', { name: /vista previa/i })).toHaveTextContent('Cargo 1')
  })

  it('shows the salary period in the preview', async () => {
    setup([offer(1, { salaryMin: 900, salaryMax: 1200, currency: 'USD', salaryPeriod: 'month' })])
    render(<OffersPage />)
    await userEvent.click((await rows())[0]!)
    expect(screen.getByRole('region', { name: /vista previa/i })).toHaveTextContent('900–1200 USD/mes')
  })
})
