import type { Offer } from '@rumbo/db/shared'
import { sourceLabel } from './sourceLabels'

type Props = { offer: Offer; onPromote: () => void; onDismiss: () => void }

function salary(o: Offer): string | null {
  const suffix = o.salaryPeriod === 'month' ? '/mes' : o.salaryPeriod === 'year' ? '/año' : ''
  const unit = `${o.currency ? ` ${o.currency}` : ''}${suffix}`
  if (o.salaryMin !== undefined && o.salaryMax !== undefined) return `${o.salaryMin}–${o.salaryMax}${unit}`
  if (o.salaryMin !== undefined) return `desde ${o.salaryMin}${unit}`
  if (o.salaryMax !== undefined) return `hasta ${o.salaryMax}${unit}`
  return null
}

export function OfferPreview({ offer, onPromote, onDismiss }: Props) {
  const facts = [offer.location, offer.mode, salary(offer)].filter(Boolean)
  return (
    <section className="offer-preview" role="region" aria-label="Vista previa">
      <header className="preview-head">
        <div>
          <h2 className="preview-title">{offer.title}</h2>
          <p className="preview-company">{offer.company}</p>
        </div>
        <div className="preview-actions">
          <button type="button" className="btn" onClick={onDismiss}>Descartar</button>
          <button type="button" className="btn btn-primary" onClick={onPromote}>Preparar</button>
        </div>
      </header>
      {facts.length > 0 && <p className="preview-facts">{facts.join(' · ')}</p>}
      {offer.reasons.length > 0 && (
        <ul className="reasons" aria-label="Por qué este puntaje">
          {offer.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}
      <p className="preview-body">{offer.description || 'Esta oferta no trae descripción.'}</p>
      <footer className="preview-foot">
        <a href={offer.url} target="_blank" rel="noreferrer">Abrir oferta original</a>
        {offer.attribution && (
          <a href={offer.url} target="_blank" rel="noreferrer" className="attribution">vía {offer.attribution}</a>
        )}
        <span className="preview-source">{sourceLabel(offer.source)}</span>
      </footer>
    </section>
  )
}
