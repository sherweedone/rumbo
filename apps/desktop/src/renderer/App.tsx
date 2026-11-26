import { useEffect, useState } from 'react'
import { CrmPage } from './crm/CrmPage'
import { CvPage } from './cv/CvPage'
import { Placeholder } from './Placeholder'
import { Sidebar } from './Sidebar'
import { SECTIONS, sectionForKey, type SectionId } from './routes'
import { useTheme } from './theme'

export function App() {
  const [active, setActive] = useState<SectionId>('inicio')
  const { theme, toggle } = useTheme()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return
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
        {active === 'crm' ? <CrmPage /> : active === 'cvs' ? <CvPage /> : <Placeholder title={section.label} phase={section.phase} />}
      </main>
    </div>
  )
}
