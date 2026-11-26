import { useEffect, useRef, useState, type DragEvent } from 'react'
import './cv.css'

type DraftFact = { key: number; text: string; enabled: boolean }
type Draft = { text: string; facts: DraftFact[] }

type Props = { onSaved?: () => void }

export function CvPage({ onSaved }: Props = {}) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [newFact, setNewFact] = useState('')
  const [over, setOver] = useState(false)
  const nextKey = useRef(1)

  const toDraft = (text: string, facts: { text: string; enabled: boolean }[]): Draft => ({
    text,
    facts: facts.map((f) => ({ key: nextKey.current++, text: f.text, enabled: f.enabled }))
  })

  useEffect(() => {
    let alive = true
    window.rumbo.cv
      .get()
      .then((cv) => alive && cv && setDraft(toDraft(cv.text, cv.facts)))
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)))
    return () => {
      alive = false
    }
  }, [])

  const apply = (r: Awaited<ReturnType<typeof window.rumbo.cv.importFile>> | null) => {
    if (!r) return
    if (!r.ok) return setError(r.message)
    setError(null)
    setStatus(null)
    setDraft(toDraft(r.text, r.facts.map((text) => ({ text, enabled: true }))))
  }

  const onDrop = async (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    const file = e.dataTransfer.files[0]
    if (file) apply(await window.rumbo.cv.importFile(file))
  }

  const patchFact = (key: number, patch: Partial<DraftFact>) =>
    setDraft((d) => d && { ...d, facts: d.facts.map((f) => (f.key === key ? { ...f, ...patch } : f)) })

  const addFact = () => {
    const text = newFact.trim()
    if (!text) return
    setDraft((d) => d && { ...d, facts: [...d.facts, { key: nextKey.current++, text, enabled: true }] })
    setNewFact('')
  }

  const save = async () => {
    if (!draft) return
    try {
      await window.rumbo.cv.save(draft.text, draft.facts.filter((f) => f.text.trim()).map(({ text, enabled }) => ({ text, enabled })))
      setStatus('CV base guardado')
      onSaved?.()
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <section className="page">
      <h1 className="page-title">CVs</h1>
      <div
        data-testid="dropzone"
        className={`dropzone${over ? ' dropzone-over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <p className="empty-title">Arrastra tu CV aquí</p>
        <p className="empty-text">PDF, DOCX o TXT. Se lee en tu Mac y no sale de él.</p>
        <button type="button" className="btn" onClick={async () => apply(await window.rumbo.cv.pick())}>
          Elegir archivo
        </button>
      </div>
      {error && <p role="alert" className="form-error">{error}</p>}
      {status && <p role="status" className="form-ok">{status}</p>}
      {draft && (
        <div className="facts">
          <h2 className="facts-title">Banco de hechos</h2>
          <p className="empty-text">El Sastre solo usará los hechos activos. Edita, desactiva o añade lo que haga falta.</p>
          <ul className="fact-list">
            {draft.facts.map((f) => (
              <li key={f.key} className="fact">
                <input type="checkbox" aria-label={f.text} checked={f.enabled} onChange={(e) => patchFact(f.key, { enabled: e.target.checked })} />
                <input className="input fact-text" value={f.text} onChange={(e) => patchFact(f.key, { text: e.target.value })} />
                <button type="button" className="btn" aria-label={`Quitar ${f.text}`} onClick={() => setDraft((d) => d && { ...d, facts: d.facts.filter((x) => x.key !== f.key) })}>
                  Quitar
                </button>
              </li>
            ))}
          </ul>
          <label className="drawer-field">
            Añadir hecho
            <input
              className="input"
              value={newFact}
              onChange={(e) => setNewFact(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addFact())}
            />
          </label>
          <button type="button" className="btn btn-primary" onClick={save}>Guardar CV base</button>
        </div>
      )}
    </section>
  )
}
