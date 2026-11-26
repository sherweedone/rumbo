import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from '../App'
import { installRumbo, makeLead } from '../test-utils'

const open = () => fireEvent.keyDown(window, { key: 'k', metaKey: true })

describe('CommandPalette', () => {
  it('Cmd+K opens and Esc closes', async () => {
    installRumbo([])
    render(<App />)
    open()
    expect(await screen.findByRole('dialog', { name: /paleta/i })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /paleta/i })).not.toBeInTheDocument())
  })

  it('typing "crm" lists Ir a CRM first', async () => {
    installRumbo([])
    render(<App />)
    open()
    await userEvent.type(await screen.findByPlaceholderText(/escribe un comando/i), 'crm')
    const options = await screen.findAllByRole('option')
    expect(options[0]).toHaveTextContent('Ir a CRM')
  })

  it('choosing a lead result opens its drawer', async () => {
    installRumbo([makeLead({ id: 9, company: 'Zafiro Labs', title: 'Backend' })])
    render(<App />)
    open()
    await userEvent.type(await screen.findByPlaceholderText(/escribe un comando/i), 'zafiro')
    await userEvent.keyboard('{Enter}')
    expect(await screen.findByRole('complementary', { name: /detalle/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Zafiro Labs' })).toBeInTheDocument()
  })

  it('"Nuevo lead" command opens the new lead form in the CRM', async () => {
    installRumbo([])
    render(<App />)
    open()
    await userEvent.type(await screen.findByPlaceholderText(/escribe un comando/i), 'nuevo lead')
    await userEvent.keyboard('{Enter}')
    expect(await screen.findByRole('dialog', { name: 'Nuevo lead' })).toBeInTheDocument()
  })

  it('Cmd+K toggles it closed again', async () => {
    installRumbo([])
    render(<App />)
    open()
    await screen.findByRole('dialog', { name: /paleta/i })
    open()
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /paleta/i })).not.toBeInTheDocument())
  })

  it('typing "cabi" shows Cabify first and hides unrelated results', async () => {
    installRumbo([
      makeLead({ id: 1, company: 'Cabify', title: 'Frontend' }),
      makeLead({ id: 2, company: 'Globant', title: 'Tech Lead' })
    ])
    render(<App />)
    open()
    await userEvent.type(await screen.findByPlaceholderText(/escribe un comando/i), 'cabi')
    const options = await screen.findAllByRole('option')
    expect(options).toHaveLength(1)
    expect(options[0]).toHaveTextContent('Cabify')
  })

  it('matching ignores accents and case', async () => {
    installRumbo([makeLead({ id: 3, company: 'Éxito Móvil', title: 'Dev' })])
    render(<App />)
    open()
    await userEvent.type(await screen.findByPlaceholderText(/escribe un comando/i), 'exito')
    expect((await screen.findAllByRole('option'))[0]).toHaveTextContent('Éxito Móvil')
  })
})
