import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { STAGES } from '@rumbo/db/shared'
import { makeLead } from '../test-utils'
import { Kanban, columnIdFor } from './Kanban'

describe('Kanban', () => {
  it('renders one column per stage with counts', () => {
    render(<Kanban leads={[makeLead({ id: 1 }), makeLead({ id: 2, stage: 'Enviada' })]} onMove={() => {}} onOpen={() => {}} />)
    expect(screen.getAllByRole('group')).toHaveLength(STAGES.length)
    const enviada = screen.getByRole('group', { name: /Enviada/ })
    expect(within(enviada).getByText('1', { selector: '.col-count' })).toBeInTheDocument()
  })

  it('dropping a card on a column calls onMove with that stage', () => {
    const onMove = vi.fn()
    render(<Kanban leads={[makeLead({ id: 7 })]} onMove={onMove} onOpen={() => {}} />)
    const card = screen.getByRole('button', { name: /Empresa 7/ })
    const target = columnIdFor('Vista')
    const dataTransfer = { getData: () => '7', setData: () => {}, effectAllowed: '', dropEffect: '' }
    fireEvent.dragStart(card, { dataTransfer })
    fireEvent.drop(screen.getByTestId(target), { dataTransfer })
    expect(onMove).toHaveBeenCalledWith(7, 'Vista')
  })

  it('card truncates a 200-character company name and an emoji name without overflow', () => {
    const long = 'A'.repeat(200)
    render(<Kanban leads={[makeLead({ id: 1, company: long }), makeLead({ id: 2, company: '🚀🚀 Cohete' })]} onMove={() => {}} onOpen={() => {}} />)
    const name = screen.getByText(long)
    expect(name.className).toContain('card-company')
    expect(screen.getByText('🚀🚀 Cohete')).toBeInTheDocument()
  })

  it('Alt+Right moves the focused card to the next stage', () => {
    const onMove = vi.fn()
    render(<Kanban leads={[makeLead({ id: 3 })]} onMove={onMove} onOpen={() => {}} />)
    fireEvent.keyDown(screen.getByRole('button', { name: /Empresa 3/ }), { key: 'ArrowRight', altKey: true })
    expect(onMove).toHaveBeenCalledWith(3, 'Preparada')
  })

  it('Alt+Left on the first stage does nothing and Enter opens', () => {
    const onMove = vi.fn()
    const onOpen = vi.fn()
    render(<Kanban leads={[makeLead({ id: 3 })]} onMove={onMove} onOpen={onOpen} />)
    const card = screen.getByRole('button', { name: /Empresa 3/ })
    fireEvent.keyDown(card, { key: 'ArrowLeft', altKey: true })
    expect(onMove).not.toHaveBeenCalled()
    fireEvent.keyDown(card, { key: 'Enter' })
    expect(onOpen).toHaveBeenCalledWith(3)
  })
})
