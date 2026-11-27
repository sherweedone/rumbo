import { useCallback, useEffect, useMemo, useState } from 'react'
import { CrmPage, type CrmIntent } from './crm/CrmPage'
import { OffersPage } from './offers/OffersPage'
import { CvPage } from './cv/CvPage'
import { Onboarding } from './onboarding/Onboarding'
import { CommandPalette } from './palette/CommandPalette'
import { buildCommands } from './palette/commands'
import { Placeholder } from './Placeholder'
import { Sidebar } from './Sidebar'
import { SECTIONS, sectionForKey, type SectionId } from './routes'
import { useTheme } from './theme'

export function App() {
  const [active, setActive] = useState<SectionId>('crm')
  const { theme, toggle } = useTheme()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [onboarded, setOnboarded] = useState<boolean | null>(null)

  useEffect(() => {
    let alive = true
    Promise.resolve()
      .then(() => window.rumbo.settings.isOnboarded())
      .then((done) => alive && setOnboarded(done))
      .catch(() => alive && setOnboarded(true))
    return () => {
      alive = false
    }
  }, [])
  const [intent, setIntent] = useState<CrmIntent | null>(null)

  const goCrm = useCallback((i: CrmIntent) => {
    setActive('crm')
    setIntent(i)
  }, [])
  const commands = useMemo(
    () => buildCommands({ navigate: setActive, toggleTheme: toggle, newLead: () => goCrm({ type: 'new-lead' }) }),
    [toggle, goCrm]
  )
  const openLead = useCallback((id: number) => goCrm({ type: 'open-lead', id }), [goCrm])
  const clearIntent = useCallback(() => setIntent(null), [])

  useEffect(() => {
    // Un archivo soltado fuera de la zona de arrastre no debe abrirse en la ventana.
    const block = (e: Event) => e.preventDefault()
    window.addEventListener('dragover', block)
    window.addEventListener('drop', block)
    return () => {
      window.removeEventListener('dragover', block)
      window.removeEventListener('drop', block)
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return
      if (e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
        return
      }
      const section = sectionForKey(e.key)
      if (!section) return
      e.preventDefault()
      setActive(section.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const section = SECTIONS.find((s) => s.id === active) ?? SECTIONS[0]!

  return (
    <div className="app">
      <Sidebar active={active} onSelect={setActive} theme={theme} onToggleTheme={toggle} />
      <main className="content">
        {active === 'crm' ? <CrmPage intent={intent} onIntentHandled={clearIntent} /> : active === 'cvs' ? <CvPage /> : active === 'ofertas' ? <OffersPage /> : <Placeholder title={section.label} phase={section.phase} onGoCrm={() => setActive('crm')} />}
      </main>
      {onboarded === false && <Onboarding onDone={() => setOnboarded(true)} />}
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} commands={commands} onOpenLead={openLead} />
    </div>
  )
}
