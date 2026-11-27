import type { UseRadar } from './useRadar'
import { sourceLabel } from './sourceLabels'

type Props = { radar: UseRadar; onOpenSources: () => void }

function progressText(p: UseRadar['progress'][string]): string {
  if (p.state === 'start') return 'Buscando…'
  if (p.state === 'done') return `${p.found ?? 0} encontradas, ${p.kept ?? 0} conservadas`
  return `Error: ${p.error ?? 'no se pudo consultar'}`
}

export function RadarBar({ radar, onOpenSources }: Props) {
  const entries = Object.entries(radar.progress)
  const summary =
    radar.inserted === null ? null : radar.inserted === 0 ? 'No hay ofertas nuevas' : radar.inserted === 1 ? '1 oferta nueva' : `${radar.inserted} ofertas nuevas`
  return (
    <div className="radar">
      <div className="radar-bar">
        <span role="status" className="radar-summary">{summary}</span>
        <button type="button" className="btn" onClick={onOpenSources}>Fuentes</button>
        <button type="button" className="btn btn-primary" disabled={radar.running} aria-busy={radar.running} onClick={() => void radar.run()}>
          {radar.running ? 'Buscando…' : 'Buscar ahora'}
        </button>
      </div>
      {entries.length > 0 && (
        <ul className="radar-progress" aria-label="Progreso por fuente">
          {entries.map(([source, p]) => (
            <li key={source} className={`radar-${p.state}`}>
              <strong>{sourceLabel(source)}</strong> <span>{progressText(p)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
