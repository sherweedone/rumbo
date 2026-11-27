import type { Offer } from '@rumbo/db/shared'
import { ageText, sourceLabel } from './sourceLabels'

type Props = { offers: Offer[]; selectedId: number | null; onSelect: (id: number) => void }

export function OfferList({ offers, selectedId, onSelect }: Props) {
  return (
    <div role="listbox" aria-label="Ofertas" className="offer-list">
      {offers.map((o) => (
        <div
          key={o.id}
          role="option"
          aria-selected={o.id === selectedId}
          tabIndex={-1}
          className="offer-row"
          onClick={() => onSelect(o.id)}
        >
          <span className={`score${o.score !== undefined && o.score >= 75 ? ' score-high' : ''}`} aria-label={`Puntaje ${o.score ?? 'sin calcular'}`}>
            {o.score ?? '–'}
          </span>
          <span className="offer-main">
            <span className="offer-title" title={o.title}>{o.title}</span>
            <span className="offer-sub" title={o.company}>{o.company}</span>
          </span>
          <span className="offer-meta">
            {sourceLabel(o.source)}
            <br />
            {ageText(o.postedAt)}
          </span>
        </div>
      ))}
    </div>
  )
}
