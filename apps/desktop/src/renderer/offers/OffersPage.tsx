import { useCallback, useEffect, useMemo, useState } from 'react'
import './offers.css'
import { OfferList } from './OfferList'
import { OfferPreview } from './OfferPreview'
import { hasOpenLayer } from '../useEscape'
import { RadarBar } from './RadarBar'
import { SourcesDialog } from './SourcesDialog'
import { useRadar } from './useRadar'
import { sourceLabel } from './sourceLabels'
import { useOffers } from './useOffers'

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

export function OffersPage() {
  const { offers, loading, error, reload, promote, dismiss } = useOffers()
  const [query, setQuery] = useState('')
  const [source, setSource] = useState('')
  const [minScore, setMinScore] = useState(0)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [showSources, setShowSources] = useState(false)
  const radar = useRadar(reload)

  const sources = useMemo(() => [...new Set(offers.map((o) => o.source))], [offers])
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return offers.filter(
      (o) =>
        (!source || o.source === source) &&
        (minScore === 0 || (o.score ?? 0) >= minScore) &&
        (!q || o.title.toLowerCase().includes(q) || o.company.toLowerCase().includes(q))
    )
  }, [offers, query, source, minScore])

  const selected = visible.find((o) => o.id === selectedId) ?? visible[0] ?? null

  const move = useCallback(
    (delta: number) => {
      if (visible.length === 0) return
      const index = Math.max(0, visible.findIndex((o) => o.id === selected?.id))
      setSelectedId(visible[Math.min(visible.length - 1, Math.max(0, index + delta))]!.id)
    },
    [visible, selected]
  )

  const advanceAfter = useCallback(
    (id: number, run: (id: number) => Promise<boolean>) => {
      const index = visible.findIndex((o) => o.id === id)
      const next = visible[index + 1] ?? visible[index - 1]
      void run(id).then((ok) => ok && setSelectedId(next?.id ?? null))
    },
    [visible]
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Una tecla mantenida (repeat) o un diálogo abierto no deben descartar ofertas por accidente.
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target) || hasOpenLayer()) return
      const key = e.key.toLowerCase()
      if (key === 'j') move(1)
      else if (key === 'k') move(-1)
      else if (key === 'p' && selected) advanceAfter(selected.id, promote)
      else if (key === 'x' && selected) advanceAfter(selected.id, dismiss)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [move, selected, advanceAfter, promote, dismiss])

  return (
    <section className="page offers-page">
      <header className="page-head">
        <h1 className="page-title">Ofertas</h1>
      </header>
      <RadarBar radar={radar} onOpenSources={() => setShowSources(true)} />
      <div className="toolbar">
        <input type="search" className="input" aria-label="Buscar" placeholder="Buscar cargo o empresa" value={query} onChange={(e) => setQuery(e.target.value)} />
        <label className="inline-field">
          Fuente
          <select className="input" value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="">Todas</option>
            {sources.map((s) => (
              <option key={s} value={s}>{sourceLabel(s)}</option>
            ))}
          </select>
        </label>
        <label className="inline-field">
          Puntaje mínimo
          <input type="range" min={0} max={100} step={5} value={minScore} onChange={(e) => setMinScore(Number(e.target.value))} />
          <output>{minScore}</output>
        </label>
      </div>
      {(error || radar.error) && <p role="alert" className="form-error">{error ?? radar.error}</p>}
      {!loading && offers.length === 0 ? (
        <div className="empty">
          <p className="empty-title">Aún no hay ofertas</p>
          <p className="empty-text">Radar busca en seis sitios con tus filtros y Brújula puntúa cada oferta contra tu CV.</p>
          <button type="button" className="btn btn-primary" disabled={radar.running} onClick={() => void radar.run()}>Buscar ofertas</button>
        </div>
      ) : visible.length === 0 && !loading ? (
        <div className="empty"><p className="empty-title">Ninguna oferta coincide con estos filtros</p></div>
      ) : (
        <div className="offers-layout">
          <OfferList offers={visible} selectedId={selected?.id ?? null} onSelect={setSelectedId} />
          {selected && (
            <OfferPreview
              offer={selected}
              onPromote={() => advanceAfter(selected.id, promote)}
              onDismiss={() => advanceAfter(selected.id, dismiss)}
            />
          )}
        </div>
      )}
      {showSources && <SourcesDialog onClose={() => setShowSources(false)} />}
    </section>
  )
}
