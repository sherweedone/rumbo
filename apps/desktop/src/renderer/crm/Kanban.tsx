import { STAGES, type Lead, type Stage } from '@rumbo/db/shared'
import { useState, type DragEvent, type KeyboardEvent } from 'react'

export const columnIdFor = (stage: Stage) => `col-${stage}`

type Props = {
  leads: Lead[]
  onMove: (id: number, to: Stage) => void
  onOpen: (id: number) => void
}

export function Kanban({ leads, onMove, onOpen }: Props) {
  const [overStage, setOverStage] = useState<Stage | null>(null)

  const drop = (e: DragEvent, stage: Stage) => {
    e.preventDefault()
    setOverStage(null)
    const id = Number(e.dataTransfer.getData('text/plain'))
    const lead = leads.find((l) => l.id === id)
    if (lead && lead.stage !== stage) onMove(id, stage)
  }

  const onCardKey = (e: KeyboardEvent, lead: Lead) => {
    if (e.key === 'Enter') return onOpen(lead.id)
    if (!e.altKey) return
    const i = STAGES.indexOf(lead.stage)
    const next = e.key === 'ArrowRight' ? STAGES[i + 1] : e.key === 'ArrowLeft' ? STAGES[i - 1] : undefined
    if (next) {
      e.preventDefault()
      onMove(lead.id, next)
    }
  }

  return (
    <div className="kanban">
      {STAGES.map((stage) => {
        const cards = leads.filter((l) => l.stage === stage)
        return (
          <div
            key={stage}
            role="group"
            aria-label={`${stage}, ${cards.length}`}
            data-testid={columnIdFor(stage)}
            className={`col${overStage === stage ? ' col-over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault()
              setOverStage(stage)
            }}
            onDragLeave={() => setOverStage((s) => (s === stage ? null : s))}
            onDrop={(e) => drop(e, stage)}
          >
            <header className="col-head">
              <span className="col-name">{stage}</span>
              <span className="col-count">{cards.length}</span>
            </header>
            <div className="col-body">
              {cards.map((l) => (
                <div
                  key={l.id}
                  role="button"
                  tabIndex={0}
                  draggable
                  className="card"
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', String(l.id))
                    e.dataTransfer.effectAllowed = 'move'
                  }}
                  onClick={() => onOpen(l.id)}
                  onKeyDown={(e) => onCardKey(e, l)}
                >
                  <span className="card-company" title={l.company}>{l.company}</span>
                  <span className="card-title" title={l.title}>{l.title}</span>
                  <span className="card-meta">
                    {l.source}
                    {l.score !== undefined ? ` · ${l.score}` : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
