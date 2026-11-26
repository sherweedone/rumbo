import type { Lead } from '@rumbo/db/shared'
import { SECTIONS, type SectionId } from '../routes'

export type Command = { id: string; label: string; hint?: string; keywords: string[]; run: () => void }

export type CommandContext = {
  navigate: (id: SectionId) => void
  toggleTheme: () => void
  newLead: () => void
}

export function buildCommands(ctx: CommandContext): Command[] {
  const nav: Command[] = SECTIONS.map((s) => ({
    id: `go-${s.id}`,
    label: `Ir a ${s.label}`,
    hint: `⌘${s.key}`,
    keywords: [s.label, s.id],
    run: () => ctx.navigate(s.id)
  }))
  return [
    ...nav,
    { id: 'new-lead', label: 'Nuevo lead', keywords: ['crear', 'añadir', 'postulación'], run: ctx.newLead },
    { id: 'toggle-theme', label: 'Cambiar tema', keywords: ['oscuro', 'claro', 'modo'], run: ctx.toggleTheme }
  ]
}

export function buildLeadCommands(leads: Lead[], open: (id: number) => void): Command[] {
  return leads.map((l) => ({
    id: `lead-${l.id}`,
    label: `${l.company} · ${l.title}`,
    hint: l.stage,
    keywords: [l.company, l.title, l.stage],
    run: () => open(l.id)
  }))
}
