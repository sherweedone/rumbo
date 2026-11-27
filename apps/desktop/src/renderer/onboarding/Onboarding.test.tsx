import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { installRumbo } from '../test-utils'
import { Onboarding } from './Onboarding'

const savedCv = { id: 1, text: 'cv', facts: [{ id: 1, text: 'Hecho', enabled: true }] }

describe('Onboarding', () => {
  it('step 1 blocks Next until a CV is saved', async () => {
    installRumbo([], {}, {})
    render(<Onboarding onDone={() => {}} />)
    expect(await screen.findByRole('button', { name: 'Siguiente' })).toBeDisabled()
  })

  it('step 1 allows Next when a base CV already exists', async () => {
    installRumbo([], {}, { get: vi.fn(async () => savedCv) })
    render(<Onboarding onDone={() => {}} />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled())
  })

  it('filters are saved when moving to step 3', async () => {
    const api = installRumbo([], {}, { get: vi.fn(async () => savedCv) })
    render(<Onboarding onDone={() => {}} />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled())
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await userEvent.type(screen.getByLabelText('Países'), 'Chile, Perú')
    await userEvent.click(screen.getByLabelText('Remoto'))
    await userEvent.type(screen.getByLabelText('Salario mínimo anual (USD)'), '2500')
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await waitFor(() =>
      expect(api.settings.saveFilters).toHaveBeenCalledWith(
        expect.objectContaining({ countries: ['Chile', 'Perú'], modes: ['remoto'], minSalary: 2500 })
      )
    )
  })

  it('steps 3 to 5 show Disponible en la Fase 2/5/3 and can be skipped', async () => {
    const api = installRumbo([], {}, { get: vi.fn(async () => savedCv) })
    const onDone = vi.fn()
    render(<Onboarding onDone={onDone} />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled())
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(await screen.findByText(/Disponible en la Fase 2/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Omitir' }))
    expect(await screen.findByText(/Disponible en la Fase 5/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Omitir' }))
    expect(await screen.findByText(/Disponible en la Fase 3/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Empezar' }))
    await waitFor(() => expect(api.settings.completeOnboarding).toHaveBeenCalled())
    expect(onDone).toHaveBeenCalled()
  })
})
