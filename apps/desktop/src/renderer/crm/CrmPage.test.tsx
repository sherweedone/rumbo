import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { installRumbo, makeLead } from '../test-utils'
import { CrmPage } from './CrmPage'

describe('CrmPage views', () => {
  it('toggles between table and kanban and moving a card calls leads.move', async () => {
    const api = installRumbo([makeLead({ id: 5, company: 'Acme' })])
    render(<CrmPage />)
    await screen.findByRole('table')
    await userEvent.click(screen.getByRole('button', { name: 'Kanban' }))
    const card = await screen.findByRole('button', { name: /Acme/ })
    card.focus()
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
    expect(api.leads.move).toHaveBeenCalledWith(5, 'Preparada')
  })
})
