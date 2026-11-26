import type { Lead } from '@rumbo/db/shared'
import { Command as Cmdk } from 'cmdk'
import { useEffect, useMemo, useState } from 'react'
import { buildLeadCommands, type Command } from './commands'
import './palette.css'

const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

// Coincidencia por subcadena: 1 al inicio, 0.9 al inicio de palabra, 0.5 en medio, 0 si no está.
export function paletteScore(value: string, search: string): number {
  const needle = normalize(search.trim())
  if (!needle) return 1
  const hay = normalize(value)
  const at = hay.indexOf(needle)
  if (at === -1) return 0
  if (at === 0) return 1
  return hay[at - 1] === ' ' ? 0.9 : 0.5
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  commands: Command[]
  onOpenLead: (id: number) => void
}

export function CommandPalette({ open, onOpenChange, commands, onOpenLead }: Props) {
  const [leads, setLeads] = useState<Lead[]>([])

  useEffect(() => {
    if (!open) return
    let alive = true
    window.rumbo.leads
      .list()
      .then((l) => alive && setLeads(l))
      .catch(() => alive && setLeads([]))
    return () => {
      alive = false
    }
  }, [open])

  const leadCommands = useMemo(() => buildLeadCommands(leads, onOpenLead), [leads, onOpenLead])

  const run = (c: Command) => {
    onOpenChange(false)
    c.run()
  }

  const item = (c: Command) => (
    <Cmdk.Item key={c.id} value={`${c.label} ${c.keywords.join(' ')}`} onSelect={() => run(c)}>
      <span>{c.label}</span>
      {c.hint && <kbd>{c.hint}</kbd>}
    </Cmdk.Item>
  )

  return (
    <Cmdk.Dialog filter={paletteScore} open={open} onOpenChange={onOpenChange} label="Paleta de comandos" className="palette" overlayClassName="palette-overlay" contentClassName="palette-content">
      <Cmdk.Input placeholder="Escribe un comando o busca un lead" />
      <Cmdk.List>
        <Cmdk.Empty>Sin resultados</Cmdk.Empty>
        <Cmdk.Group heading="Acciones">{commands.map(item)}</Cmdk.Group>
        {leadCommands.length > 0 && <Cmdk.Group heading="Leads">{leadCommands.map(item)}</Cmdk.Group>}
      </Cmdk.List>
    </Cmdk.Dialog>
  )
}
