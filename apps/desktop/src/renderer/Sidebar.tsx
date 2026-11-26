import { SECTIONS, type SectionId } from './routes'

const ICONS: Record<SectionId, string> = {
  inicio: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  ofertas: 'M4 7h16M4 12h16M4 17h10',
  agentes: 'M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-8 18a8 8 0 0 1 16 0',
  crm: 'M4 4h5v16H4zM10 4h5v10h-5zM16 4h4v13h-4z',
  cvs: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
  correo: 'M3 6h18v12H3zM3 7l9 7 9-7',
  ajustes: 'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM4 12h2m12 0h2M12 4v2m0 12v2'
}

type Props = {
  active: SectionId
  onSelect: (id: SectionId) => void
  theme?: 'light' | 'dark'
  onToggleTheme?: () => void
}

export function Sidebar({ active, onSelect, theme = 'light', onToggleTheme }: Props) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="brand-mark" aria-hidden="true" />
        <span className="brand-name">Rumbo</span>
      </div>
      <nav aria-label="Secciones">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className="nav-item"
            aria-current={active === s.id ? 'page' : undefined}
            onClick={() => onSelect(s.id)}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d={ICONS[s.id]} />
            </svg>
            <span className="nav-label">{s.label}</span>
            <kbd className="nav-key">⌘{s.key}</kbd>
          </button>
        ))}
      </nav>
      <div className="sidebar-foot">
        <button type="button" className="nav-item" aria-label="Cambiar tema" onClick={onToggleTheme}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d={theme === 'dark' ? 'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z' : 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2v2m0 16v2M2 12h2m16 0h2'} />
          </svg>
          <span className="nav-label">{theme === 'dark' ? 'Modo oscuro' : 'Modo claro'}</span>
        </button>
      </div>
    </aside>
  )
}
