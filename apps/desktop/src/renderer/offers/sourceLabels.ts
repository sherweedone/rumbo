export const SOURCE_LABELS: Record<string, string> = {
  getonbrd: 'GetOnBrd',
  remoteok: 'Remote OK',
  weworkremotely: 'We Work Remotely',
  greenhouse: 'Greenhouse',
  lever: 'Lever',
  ashby: 'Ashby'
}

export const sourceLabel = (id: string): string => SOURCE_LABELS[id] ?? id

export function ageText(iso: string | undefined, now: Date = new Date()): string {
  if (!iso) return 'sin fecha'
  const days = Math.floor((now.getTime() - Date.parse(iso)) / 86_400_000)
  if (!Number.isFinite(days) || days < 0) return 'sin fecha'
  if (days === 0) return 'hoy'
  return days === 1 ? 'hace 1 día' : `hace ${days} días`
}
