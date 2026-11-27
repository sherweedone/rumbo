import type { Boards } from '@rumbo/db/shared'
import { useEffect, useRef, useState } from 'react'
import { useEscapeLayer } from '../useEscape'
import { SOURCE_LABELS } from './sourceLabels'

const BOARD_SOURCES = ['greenhouse', 'lever', 'ashby'] as const
type Props = { onClose: () => void }

const toLines = (list: string[]) => list.join('\n')
const toList = (text: string) => text.split(/[\n,]+/).map((t) => t.trim()).filter(Boolean)

export function SourcesDialog({ onClose }: Props) {
  const [text, setText] = useState<Record<string, string> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  useEscapeLayer(onClose)

  useEffect(() => {
    panel.current?.focus()
  }, [])

  useEffect(() => {
    let alive = true
    window.rumbo.settings
      .getBoards()
      .then((b) => alive && setText({ greenhouse: toLines(b.greenhouse), lever: toLines(b.lever), ashby: toLines(b.ashby) }))
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)))
    return () => {
      alive = false
    }
  }, [])

  const save = async () => {
    if (!text) return
    const boards: Boards = { greenhouse: toList(text['greenhouse'] ?? ''), lever: toList(text['lever'] ?? ''), ashby: toList(text['ashby'] ?? '') }
    try {
      await window.rumbo.settings.saveBoards(boards)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div ref={panel} tabIndex={-1} className="modal modal-wide" role="dialog" aria-modal="true" aria-label="Fuentes de ofertas" onMouseDown={(e) => e.stopPropagation()}>
        <h2>Fuentes de ofertas</h2>
        <ul className="source-list">
          {Object.entries(SOURCE_LABELS).map(([id, label]) => (
            <li key={id}>
              <strong>{label}</strong>
              <span className="empty-text">{(BOARD_SOURCES as readonly string[]).includes(id) ? ' Busca en las empresas que añadas abajo.' : ' Busca en todo el sitio.'}</span>
            </li>
          ))}
        </ul>
        {text &&
          BOARD_SOURCES.map((id) => (
            <label key={id} className="drawer-field">
              Empresas de {SOURCE_LABELS[id]}
              <textarea
                className="input"
                rows={3}
                value={text[id] ?? ''}
                onChange={(e) => setText({ ...text, [id]: e.target.value })}
                placeholder="Una por línea, por ejemplo: stripe"
              />
            </label>
          ))}
        {error && <p role="alert" className="form-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn btn-primary" onClick={save} disabled={!text}>Guardar</button>
        </div>
      </div>
    </div>
  )
}
