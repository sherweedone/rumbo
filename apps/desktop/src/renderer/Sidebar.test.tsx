import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from './App'
import { Sidebar } from './Sidebar'
import { SECTIONS } from './routes'

describe('Sidebar', () => {
  it('renders the seven sections in order', () => {
    render(<Sidebar active="inicio" onSelect={() => {}} />)
    const labels = screen.getAllByRole('button').map((b) => b.textContent?.replace(/⌘\d/, '').trim())
    expect(labels.slice(0, 7)).toEqual(['Inicio', 'Ofertas', 'Agentes', 'CRM', 'CVs', 'Correo', 'Ajustes'])
    expect(SECTIONS.map((s) => s.key)).toEqual(['1', '2', '3', '4', '5', '6', '7'])
  })

  it('Cmd+4 navigates to CRM', () => {
    render(<App />)
    fireEvent.keyDown(window, { key: '4', metaKey: true })
    expect(screen.getByRole('button', { name: /CRM/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('heading', { level: 1, name: 'CRM' })).toBeInTheDocument()
  })

  it('theme toggles dark class on root and persists', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /cambiar tema/i }))
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('rumbo-theme')).toBe('dark')
  })

  it('placeholder sections say which phase brings them', () => {
    render(<App />)
    fireEvent.keyDown(window, { key: '3', ctrlKey: true })
    expect(screen.getByText(/Disponible en la Fase 4/)).toBeInTheDocument()
  })
})
