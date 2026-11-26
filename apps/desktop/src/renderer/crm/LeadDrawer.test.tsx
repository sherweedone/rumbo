import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { installRumbo, makeLead } from '../test-utils'
import { CrmPage } from './CrmPage'
import { LeadDrawer } from './LeadDrawer'
import { Timeline } from './Timeline'

const lead = makeLead({ id: 4, company: 'Acme', title: 'Dev Senior', url: 'https://acme.test/job', stage: 'Enviada' })

describe('LeadDrawer', () => {
  it('drawer shows company, title, link and current stage', async () => {
    installRumbo([lead])
    render(<LeadDrawer lead={lead} onClose={() => {}} onMove={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Acme' })).toBeInTheDocument()
    expect(screen.getByText('Dev Senior')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /oferta/i })).toHaveAttribute('href', 'https://acme.test/job')
    expect(screen.getByLabelText('Etapa')).toHaveValue('Enviada')
  })

  it('changing the stage calls onMove', async () => {
    installRumbo([lead])
    const onMove = vi.fn()
    render(<LeadDrawer lead={lead} onClose={() => {}} onMove={onMove} />)
    await userEvent.selectOptions(screen.getByLabelText('Etapa'), 'Entrevista')
    expect(onMove).toHaveBeenCalledWith(4, 'Entrevista')
  })

  it('adding a note appends it without reload', async () => {
    const api = installRumbo([lead])
    render(<LeadDrawer lead={lead} onClose={() => {}} onMove={() => {}} />)
    await userEvent.type(screen.getByLabelText('Nueva nota'), 'Llamé al recruiter')
    await userEvent.click(screen.getByRole('button', { name: 'Añadir nota' }))
    await waitFor(() => expect(api.leads.addNote).toHaveBeenCalledWith(4, 'Llamé al recruiter'))
    expect(await screen.findByText('Llamé al recruiter')).toBeInTheDocument()
  })
})

describe('Timeline', () => {
  it('timeline lists stage changes and notes in order', () => {
    render(
      <Timeline
        events={[
          { id: 1, leadId: 1, kind: 'stage', from: 'Descubierta', to: 'Enviada', at: '2026-01-02T00:00:00.000Z' },
          { id: 2, leadId: 1, kind: 'note', text: 'Hola', at: '2026-01-03T00:00:00.000Z' }
        ]}
      />
    )
    const items = screen.getAllByRole('listitem').map((i) => i.textContent)
    expect(items[0]).toContain('Descubierta → Enviada')
    expect(items[1]).toContain('Hola')
  })

  it('shows an empty message with no events', () => {
    render(<Timeline events={[]} />)
    expect(screen.getByText('Sin actividad todavía')).toBeInTheDocument()
  })
})

describe('CrmPage drawer', () => {
  it('Esc closes the drawer and returns focus to the row', async () => {
    installRumbo([lead])
    render(<CrmPage />)
    const row = (await screen.findByText('Acme')).closest('tr')!
    row.focus()
    await userEvent.keyboard('{Enter}')
    expect(await screen.findByRole('complementary', { name: /detalle/i })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('complementary', { name: /detalle/i })).not.toBeInTheDocument())
    expect(row).toHaveFocus()
  })
})

describe('CrmPage create errors', () => {
  it('shows a readable duplicate message and keeps the form open', async () => {
    installRumbo([], {
      create: async () => ({ ok: false as const, code: 'duplicate' as const, message: 'Ya existe un lead con esa oferta.' })
    })
    render(<CrmPage />)
    await screen.findByText('Aún no hay postulaciones')
    await userEvent.click(screen.getAllByRole('button', { name: /nuevo lead/i })[0]!)
    await userEvent.type(screen.getByLabelText('Empresa'), 'Acme')
    await userEvent.type(screen.getByLabelText('Cargo'), 'Dev')
    await userEvent.type(screen.getByLabelText('Enlace'), 'https://a.test/1')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe un lead con esa oferta.')
    expect(screen.getByRole('dialog', { name: 'Nuevo lead' })).toBeInTheDocument()
  })
})
