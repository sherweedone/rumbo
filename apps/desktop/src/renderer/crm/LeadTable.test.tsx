import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { installRumbo, makeLead } from '../test-utils'
import { CrmPage } from './CrmPage'
import { LeadTable } from './LeadTable'

describe('CrmPage table', () => {
  it('shows empty state with "Aún no hay postulaciones" and a create button when no leads', async () => {
    installRumbo([])
    render(<CrmPage />)
    expect(await screen.findByText('Aún no hay postulaciones')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /nuevo lead/i }).length).toBeGreaterThan(0)
  })

  it('filters rows by search text', async () => {
    installRumbo([makeLead({ id: 1, company: 'Acme' }), makeLead({ id: 2, company: 'Zeta' })])
    render(<CrmPage />)
    await screen.findByText('Acme')
    await userEvent.type(screen.getByRole('searchbox'), 'zet')
    expect(screen.queryByText('Acme')).not.toBeInTheDocument()
    expect(screen.getByText('Zeta')).toBeInTheDocument()
  })

  it('creates a lead from the form and shows it', async () => {
    const api = installRumbo([])
    render(<CrmPage />)
    await screen.findByText('Aún no hay postulaciones')
    await userEvent.click(screen.getAllByRole('button', { name: /nuevo lead/i })[0]!)
    await userEvent.type(screen.getByLabelText('Empresa'), 'Nueva SA')
    await userEvent.type(screen.getByLabelText('Cargo'), 'QA')
    await userEvent.type(screen.getByLabelText('Enlace'), 'https://n.test/1')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(api.leads.create).toHaveBeenCalled())
    expect(await screen.findByText('Nueva SA')).toBeInTheDocument()
  })
})

describe('LeadTable', () => {
  const leads = [makeLead({ id: 1, company: 'Beta' }), makeLead({ id: 2, company: 'Alfa' })]

  it('sorts by column on header click', async () => {
    render(<LeadTable leads={leads} onOpen={() => {}} />)
    const names = () => within(screen.getByRole('table')).getAllByRole('row').slice(1).map((r) => r.querySelector('td')?.textContent)
    await userEvent.click(screen.getByRole('button', { name: /empresa/i }))
    expect(names()).toEqual(['Alfa', 'Beta'])
    await userEvent.click(screen.getByRole('button', { name: /empresa/i }))
    expect(names()).toEqual(['Beta', 'Alfa'])
  })

  it('Enter on a row opens detail', () => {
    const onOpen = vi.fn()
    render(<LeadTable leads={leads} onOpen={onOpen} />)
    const row = screen.getByText('Alfa').closest('tr')!
    fireEvent.keyDown(row, { key: 'Enter' })
    expect(onOpen).toHaveBeenCalledWith(2)
  })
})
