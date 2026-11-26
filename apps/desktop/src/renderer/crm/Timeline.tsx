import type { LeadEvent } from '@rumbo/db/shared'

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export function Timeline({ events }: { events: LeadEvent[] }) {
  if (events.length === 0) return <p className="empty-text">Sin actividad todavía</p>
  return (
    <ol className="timeline">
      {events.map((e) => (
        <li key={e.id} className={`tl-item tl-${e.kind}`}>
          <span className="tl-text">
            {e.kind === 'stage' ? `${e.from ?? '?'} → ${e.to ?? '?'}` : e.text}
          </span>
          <time className="tl-time" dateTime={e.at}>{fmt(e.at)}</time>
        </li>
      ))}
    </ol>
  )
}
