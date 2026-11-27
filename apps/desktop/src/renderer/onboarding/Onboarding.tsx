import type { Filters, LeadMode } from '@rumbo/db/shared'
import { useEffect, useState } from 'react'
import { CvPage } from '../cv/CvPage'
import './onboarding.css'

type Props = { onDone: () => void }

const STEPS = ['Tu CV', 'Filtros', 'Sitios', 'Correo', 'Motor de IA'] as const
const PLACEHOLDERS: Record<number, { title: string; phase: number; text: string }> = {
  2: { title: 'Conectar sitios', phase: 2, text: 'Aquí iniciarás sesión en GetOnBrd, LinkedIn e Indeed.' },
  3: { title: 'Conectar correo', phase: 5, text: 'El Cartero leerá tu correo para actualizar el CRM solo.' },
  4: { title: 'Elegir motor de IA', phase: 3, text: 'Elegirás un modelo local con Ollama o tu propia clave de API.' }
}
const MODE_LABELS: [LeadMode, string][] = [['remoto', 'Remoto'], ['hibrido', 'Híbrido'], ['presencial', 'Presencial']]

const splitList = (value: string) => value.split(',').map((v) => v.trim()).filter(Boolean)

export function Onboarding({ onDone }: Props) {
  const [step, setStep] = useState(0)
  const [hasCv, setHasCv] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [countries, setCountries] = useState('')
  const [languages, setLanguages] = useState('')
  const [include, setInclude] = useState('')
  const [exclude, setExclude] = useState('')
  const [modes, setModes] = useState<LeadMode[]>([])
  const [minSalary, setMinSalary] = useState('')
  const [easyOnly, setEasyOnly] = useState(false)

  useEffect(() => {
    let alive = true
    window.rumbo.cv.get().then((cv) => alive && setHasCv(Boolean(cv))).catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  const saveFiltersAndNext = async () => {
    const filters: Filters = {
      countries: splitList(countries),
      modes,
      languages: splitList(languages),
      include: splitList(include),
      exclude: splitList(exclude),
      blockedCompanies: [],
      easyApplyOnly: easyOnly,
      ...(minSalary.trim() && { minSalary: Number(minSalary) })
    }
    try {
      await window.rumbo.settings.saveFilters(filters)
      setError(null)
      setStep(2)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  const finish = async () => {
    try {
      await window.rumbo.settings.completeOnboarding()
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  const toggleMode = (m: LeadMode) => setModes((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]))
  const placeholder = PLACEHOLDERS[step]

  return (
    <div className="onboarding" role="dialog" aria-label="Bienvenida a Rumbo">
      <ol className="steps" aria-label="Progreso">
        {STEPS.map((s, i) => (
          <li key={s} className={i === step ? 'step step-on' : i < step ? 'step step-done' : 'step'} aria-current={i === step ? 'step' : undefined}>
            <span className="step-n">{i + 1}</span>
            {s}
          </li>
        ))}
      </ol>
      <div className="onboarding-body">
        {step === 0 && (
          <>
            <CvPage onSaved={() => setHasCv(true)} />
            {!hasCv && <p className="empty-text onboarding-hint">Guarda tu CV base para continuar.</p>}
          </>
        )}
        {step === 1 && (
          <section className="page">
            <h1 className="page-title">¿Qué empleo buscas?</h1>
            <div className="filter-grid">
              <label className="drawer-field">Países<input className="input" value={countries} onChange={(e) => setCountries(e.target.value)} placeholder="Chile, Perú" /></label>
              <label className="drawer-field">Idiomas<input className="input" value={languages} onChange={(e) => setLanguages(e.target.value)} placeholder="es, en" /></label>
              <label className="drawer-field">Palabras a incluir<input className="input" value={include} onChange={(e) => setInclude(e.target.value)} placeholder="react, node" /></label>
              <label className="drawer-field">Palabras a excluir<input className="input" value={exclude} onChange={(e) => setExclude(e.target.value)} placeholder="php" /></label>
              <label className="drawer-field">Salario mínimo anual (USD)<input className="input" type="number" min="0" value={minSalary} onChange={(e) => setMinSalary(e.target.value)} /></label>
            </div>
            <fieldset className="modes">
              <legend>Modalidad</legend>
              {MODE_LABELS.map(([m, label]) => (
                <label key={m} className="check"><input type="checkbox" checked={modes.includes(m)} onChange={() => toggleMode(m)} />{label}</label>
              ))}
            </fieldset>
            <label className="check"><input type="checkbox" checked={easyOnly} onChange={(e) => setEasyOnly(e.target.checked)} />Solo solicitudes sencillas</label>
          </section>
        )}
        {placeholder && (
          <section className="page">
            <h1 className="page-title">{placeholder.title}</h1>
            <div className="empty">
              <p className="empty-title">Disponible en la Fase {placeholder.phase}</p>
              <p className="empty-text">{placeholder.text}</p>
            </div>
          </section>
        )}
        {error && <p role="alert" className="form-error">{error}</p>}
      </div>
      <footer className="onboarding-foot">
        {step > 0 && <button type="button" className="btn" onClick={() => setStep(step - 1)}>Atrás</button>}
        <span className="spacer" />
        {step === 0 && <button type="button" className="btn btn-primary" disabled={!hasCv} onClick={() => setStep(1)}>Siguiente</button>}
        {step === 1 && <button type="button" className="btn btn-primary" onClick={saveFiltersAndNext}>Siguiente</button>}
        {(step === 2 || step === 3) && <button type="button" className="btn" onClick={() => setStep(step + 1)}>Omitir</button>}
        {step === 4 && <button type="button" className="btn btn-primary" onClick={finish}>Empezar</button>}
      </footer>
    </div>
  )
}
