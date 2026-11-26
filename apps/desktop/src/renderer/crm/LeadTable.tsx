import type { Lead } from '@rumbo/db/shared'
import { useMemo, useState, type KeyboardEvent } from 'react'
import { StageBadge } from './StageBadge'

type SortKey = 'company' | 'title' | 'stage' | 'source' | 'score' | 'updatedAt'
type Sort = { key: SortKey; dir: 'asc' | 'desc' }

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: 'company', label: 'Empresa' },
  { key: 'title', label: 'Cargo' },
  { key: 'stage', label: 'Etapa' },
  { key: 'source', label: 'Origen' },
  { key: 'score', label: 'Puntaje' },
  { key: 'updatedAt', label: 'Actualizado' }
]

function compare(a: Lead, b: Lead, key: SortKey): number {
  const av = a[key] ?? ''
  const bv = b[key] ?? ''
  if (typeof av === 'number' && typeof bv === 'number') return av - bv
  return String(av).localeCompare(String(bv), 'es', { sensitivity: 'base' })
}

type Props = { leads: Lead[]; onOpen: (id: number) => void }

export function LeadTable({ leads, onOpen }: Props) {
  const [sort, setSort] = useState<Sort | null>(null)

  const rows = useMemo(() => {
    if (!sort) return leads
    const sorted = [...leads].sort((a, b) => compare(a, b, sort.key))
    return sort.dir === 'asc' ? sorted : sorted.reverse()
  }, [leads, sort])

  const toggle = (key: SortKey) =>
    setSort((s) => (s?.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))

  const onRowKey = (e: KeyboardEvent<HTMLTableRowElement>, id: number) => {
    if (e.key === 'Enter') {
      onOpen(id)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      ;(e.currentTarget.nextElementSibling as HTMLElement | null)?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      ;(e.currentTarget.previousElementSibling as HTMLElement | null)?.focus()
    }
  }

  return (
    <div className="table-wrap">
    <table className="lead-table">
      <thead>
        <tr>
          {COLUMNS.map((c) => (
            <th
              key={c.key}
              scope="col"
              aria-sort={sort?.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
            >
              <button type="button" className="th-btn" onClick={() => toggle(c.key)}>
                {c.label}
                <span aria-hidden="true" className="th-arrow">
                  {sort?.key === c.key ? (sort.dir === 'asc' ? '↑' : '↓') : ''}
                </span>
              </button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((l) => (
          <tr key={l.id} tabIndex={0} onClick={() => onOpen(l.id)} onKeyDown={(e) => onRowKey(e, l.id)}>
            <td className="cell-strong">{l.company}</td>
            <td>{l.title}</td>
            <td>
              <StageBadge stage={l.stage} />
            </td>
            <td>{l.source}</td>
            <td>{l.score ?? '-'}</td>
            <td>{new Date(l.updatedAt).toLocaleDateString('es')}</td>
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  )
}
