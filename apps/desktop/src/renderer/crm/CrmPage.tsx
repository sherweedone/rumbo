import { STAGES, type Stage } from '@rumbo/db/shared'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './crm.css'
import { Kanban } from './Kanban'
import { LeadDrawer } from './LeadDrawer'
import { LeadTable } from './LeadTable'
import { NewLeadDialog } from './NewLeadDialog'
import { useLeads } from './useLeads'

export type CrmIntent = { type: 'new-lead' } | { type: 'open-lead'; id: number }

type Props = { intent?: CrmIntent | null; onIntentHandled?: () => void }

export function CrmPage({ intent = null, onIntentHandled }: Props) {
  const { leads, loading, error, create, move } = useLeads()
  const [view, setView] = useState<'tabla' | 'kanban'>('tabla')
  const [query, setQuery] = useState('')
  const [stage, setStage] = useState<Stage | ''>('')
  const [creating, setCreating] = useState(false)
  const [openId, setOpenId] = useState<number | null>(null)
  const opener = useRef<HTMLElement | null>(null)

  const open = useCallback((id: number) => {
    opener.current = document.activeElement as HTMLElement | null
    setOpenId(id)
  }, [])
  const close = useCallback(() => {
    setOpenId(null)
    opener.current?.focus()
  }, [])
  useEffect(() => {
    if (!intent) return
    if (intent.type === 'new-lead') {
      setCreating(true)
      onIntentHandled?.()
    } else if (leads.some((l) => l.id === intent.id)) {
      open(intent.id)
      onIntentHandled?.()
    }
  }, [intent, leads, open, onIntentHandled])

  const openLead = openId === null ? undefined : leads.find((l) => l.id === openId)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return leads.filter(
      (l) =>
        (!stage || l.stage === stage) &&
        (!q || l.company.toLowerCase().includes(q) || l.title.toLowerCase().includes(q))
    )
  }, [leads, query, stage])

  return (
    <section className="page">
      <header className="page-head">
        <h1 className="page-title">CRM</h1>
        <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
          Nuevo lead
        </button>
      </header>
      <div className="toolbar">
        <input
          type="search"
          className="input"
          placeholder="Buscar empresa o cargo"
          aria-label="Buscar"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select className="input" aria-label="Filtrar por etapa" value={stage} onChange={(e) => setStage(e.target.value as Stage | '')}>
          <option value="">Todas las etapas</option>
          {STAGES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <div className="view-toggle" role="group" aria-label="Vista">
          <button type="button" aria-pressed={view === 'tabla'} onClick={() => setView('tabla')}>Tabla</button>
          <button type="button" aria-pressed={view === 'kanban'} onClick={() => setView('kanban')}>Kanban</button>
        </div>
      </div>
      {error && <p role="alert" className="form-error">{error}</p>}
      {!loading && leads.length === 0 ? (
        <div className="empty">
          <p className="empty-title">Aún no hay postulaciones</p>
          <p className="empty-text">Crea tu primer lead a mano. Los agentes los añadirán solos en fases siguientes.</p>
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
            Nuevo lead
          </button>
        </div>
      ) : visible.length === 0 && !loading ? (
        <div className="empty"><p className="empty-title">Sin resultados</p></div>
      ) : (
        view === 'tabla' ? (
          <LeadTable leads={visible} onOpen={open} />
        ) : (
          <Kanban leads={visible} onMove={(id, to) => void move(id, to)} onOpen={open} />
        )
      )}
      {openLead && <LeadDrawer lead={openLead} onClose={close} onMove={(id, to) => void move(id, to)} />}
      {creating && <NewLeadDialog onSave={create} onClose={() => setCreating(false)} />}
    </section>
  )
}
