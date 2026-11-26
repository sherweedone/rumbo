import { STAGES, type Stage } from '@rumbo/db'
import { useMemo, useState } from 'react'
import './crm.css'
import { LeadTable } from './LeadTable'
import { NewLeadDialog } from './NewLeadDialog'
import { useLeads } from './useLeads'

export function CrmPage() {
  const { leads, loading, error, create } = useLeads()
  const [query, setQuery] = useState('')
  const [stage, setStage] = useState<Stage | ''>('')
  const [creating, setCreating] = useState(false)
  const [, setOpenId] = useState<number | null>(null)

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
        <LeadTable leads={visible} onOpen={setOpenId} />
      )}
      {creating && <NewLeadDialog onSave={create} onClose={() => setCreating(false)} />}
    </section>
  )
}
