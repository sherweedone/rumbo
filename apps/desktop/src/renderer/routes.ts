export type SectionId = 'inicio' | 'ofertas' | 'agentes' | 'crm' | 'cvs' | 'correo' | 'ajustes'

export type Section = { id: SectionId; label: string; key: string; phase: number }

export const SECTIONS: readonly Section[] = [
  { id: 'inicio', label: 'Inicio', key: '1', phase: 2 },
  { id: 'ofertas', label: 'Ofertas', key: '2', phase: 2 },
  { id: 'agentes', label: 'Agentes', key: '3', phase: 4 },
  { id: 'crm', label: 'CRM', key: '4', phase: 1 },
  { id: 'cvs', label: 'CVs', key: '5', phase: 1 },
  { id: 'correo', label: 'Correo', key: '6', phase: 5 },
  { id: 'ajustes', label: 'Ajustes', key: '7', phase: 6 }
]

export function sectionForKey(key: string): Section | undefined {
  return SECTIONS.find((s) => s.key === key)
}
