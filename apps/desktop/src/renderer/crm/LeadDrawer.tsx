import { STAGES, type Lead, type LeadEvent, type Stage } from '@rumbo/db/shared'
import { useEffect, useState, type FormEvent } from 'react'
import { StageBadge } from './StageBadge'
import { Timeline } from './Timeline'

type Props = {
  lead: Lead
  onClose: () => void
  onMove: (id: number, to: Stage) => void
}

export function LeadDrawer({ lead, onClose, onMove }: Props) {
  const [events, setEvents] = useState<LeadEvent[]>([])
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    window.rumbo.leads
      .timeline(lead.id)
      .then((list) => alive && setEvents(list))
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)))
    return () => {
      alive = false
    }
  }, [lead.id, lead.stage])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const addNote = async (e: FormEvent) => {
    e.preventDefault()
    const text = note.trim()
    if (!text) return
    try {
      const created = await window.rumbo.leads.addNote(lead.id, text)
      setEvents((prev) => [...prev, created])
      setNote('')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <aside className="drawer" role="complementary" aria-label="Detalle del lead">
      <header className="drawer-head">
        <div>
          <h2 className="drawer-title">{lead.company}</h2>
          <p className="drawer-sub">{lead.title}</p>
        </div>
        <button type="button" className="btn" onClick={onClose} aria-label="Cerrar detalle">✕</button>
      </header>
      <div className="drawer-row">
        <StageBadge stage={lead.stage} />
        <a href={lead.url} target="_blank" rel="noreferrer">Abrir oferta</a>
      </div>
      <label className="drawer-field">
        Etapa
        <select className="input" value={lead.stage} onChange={(e) => onMove(lead.id, e.target.value as Stage)}>
          {STAGES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>
      <h3 className="drawer-h3">Actividad</h3>
      <Timeline events={events} />
      <form onSubmit={addNote} className="note-form">
        <label className="drawer-field">
          Nueva nota
          <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button type="submit" className="btn btn-primary">Añadir nota</button>
      </form>
      {error && <p role="alert" className="form-error">{error}</p>}
    </aside>
  )
}
