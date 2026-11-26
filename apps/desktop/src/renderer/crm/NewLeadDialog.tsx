import type { NewLead } from '@rumbo/db/shared'
import { useEffect, useState, type FormEvent } from 'react'

type Props = { onSave: (input: NewLead) => Promise<unknown>; onClose: () => void }

export function NewLeadDialog({ onSave, onClose }: Props) {
  const [company, setCompany] = useState('')
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [source, setSource] = useState('manual')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await onSave({ company, title, url, source })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Nuevo lead"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <h2>Nuevo lead</h2>
        <label>
          Empresa
          <input value={company} onChange={(e) => setCompany(e.target.value)} required autoFocus />
        </label>
        <label>
          Cargo
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label>
          Enlace
          <input value={url} onChange={(e) => setUrl(e.target.value)} required />
        </label>
        <label>
          Origen
          <input value={source} onChange={(e) => setSource(e.target.value)} required />
        </label>
        {error && <p role="alert" className="form-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary">Guardar</button>
        </div>
      </form>
    </div>
  )
}
