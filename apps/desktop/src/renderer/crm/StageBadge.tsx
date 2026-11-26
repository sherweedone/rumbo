import type { Stage } from '@rumbo/db/shared'

const TONE: Record<Stage, string> = {
  Descubierta: 'neutral',
  Preparada: 'neutral',
  Enviada: 'info',
  Vista: 'info',
  Respuesta: 'good',
  Entrevista: 'good',
  Oferta: 'good',
  Contratado: 'good',
  Rechazada: 'bad',
  'Sin respuesta': 'muted'
}

export function StageBadge({ stage }: { stage: Stage }) {
  return (
    <span className={`badge badge-${TONE[stage]}`}>
      <span className="badge-dot" aria-hidden="true" />
      {stage}
    </span>
  )
}
