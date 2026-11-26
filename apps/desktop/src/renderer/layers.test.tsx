import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from './App'
import { installRumbo, makeLead } from './test-utils'

const lead = makeLead({ id: 1, company: 'Acme' })
const drawer = () => screen.queryByRole('complementary', { name: /detalle/i })

async function openDrawer() {
  const row = (await screen.findByText('Acme')).closest('tr')!
  row.focus()
  await userEvent.keyboard('{Enter}')
  await screen.findByRole('complementary', { name: /detalle/i })
}

describe('app behaviour', () => {
  it('opens in the CRM, not on an empty placeholder', async () => {
    installRumbo([lead])
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'CRM' })).toBeInTheDocument()
  })

  it('placeholder sections offer a way to the CRM', async () => {
    installRumbo([lead])
    render(<App />)
    fireEvent.keyDown(window, { key: '1', metaKey: true })
    await userEvent.click(await screen.findByRole('button', { name: 'Ir al CRM' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'CRM' })).toBeInTheDocument()
  })

  it('a file dropped outside any dropzone does not navigate away', () => {
    installRumbo([])
    render(<App />)
    const ev = new Event('drop', { bubbles: true, cancelable: true })
    document.body.dispatchEvent(ev)
    expect(ev.defaultPrevented).toBe(true)
  })
})

describe('escape layers', () => {
  it('Esc with the palette open over the drawer closes only the palette', async () => {
    installRumbo([lead])
    render(<App />)
    await openDrawer()
    fireEvent.keyDown(window, { key: 'k', metaKey: true })
    await screen.findByRole('dialog', { name: /paleta/i })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /paleta/i })).not.toBeInTheDocument())
    expect(drawer()).toBeInTheDocument()
  })

  it('Esc with the new lead form over the drawer closes only the form', async () => {
    installRumbo([lead])
    render(<App />)
    await openDrawer()
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo lead' }))
    await screen.findByRole('dialog', { name: 'Nuevo lead' })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Nuevo lead' })).not.toBeInTheDocument())
    expect(drawer()).toBeInTheDocument()
  })

  it('moves focus into the drawer when it opens', async () => {
    installRumbo([lead])
    render(<App />)
    await openDrawer()
    expect(drawer()).toContainElement(document.activeElement as HTMLElement)
  })
})
