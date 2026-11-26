import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { installRumbo } from '../test-utils'
import { CvPage } from './CvPage'

const file = () => new File(['x'], 'cv.pdf', { type: 'application/pdf' })
const drop = (el: HTMLElement) => fireEvent.drop(el, { dataTransfer: { files: [file()] } })

describe('CvPage', () => {
  it('shows the Spanish error and saves nothing when the file has no text', async () => {
    const api = installRumbo([], {}, {
      importFile: vi.fn(async () => ({ ok: false as const, code: 'no-text' as const, message: 'No se pudo leer texto de este archivo.' }))
    })
    render(<CvPage />)
    drop(await screen.findByTestId('dropzone'))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo leer texto')
    expect(screen.queryByRole('button', { name: 'Guardar CV base' })).not.toBeInTheDocument()
    expect(api.cv.save).not.toHaveBeenCalled()
  })

  it('imports facts, lets the user disable one, and saves', async () => {
    const api = installRumbo([], {}, {
      importFile: vi.fn(async () => ({ ok: true as const, text: 'texto cv', facts: ['Hecho uno largo', 'Hecho dos largo'] }))
    })
    render(<CvPage />)
    drop(await screen.findByTestId('dropzone'))
    await screen.findByDisplayValue('Hecho uno largo')
    await userEvent.click(screen.getByRole('checkbox', { name: /Hecho dos largo/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar CV base' }))
    await waitFor(() =>
      expect(api.cv.save).toHaveBeenCalledWith('texto cv', [
        { text: 'Hecho uno largo', enabled: true },
        { text: 'Hecho dos largo', enabled: false }
      ])
    )
  })

  it('loads the saved base cv on open and can add a fact', async () => {
    installRumbo([], {}, {
      get: vi.fn(async () => ({ id: 1, text: 'guardado', facts: [{ id: 1, text: 'Hecho previo', enabled: true }] }))
    })
    render(<CvPage />)
    expect(await screen.findByDisplayValue('Hecho previo')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Añadir hecho'), 'Nuevo logro importante{Enter}')
    expect(screen.getByDisplayValue('Nuevo logro importante')).toBeInTheDocument()
  })
})
