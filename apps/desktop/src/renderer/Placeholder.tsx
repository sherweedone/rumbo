type Props = { title: string; phase: number }

export function Placeholder({ title, phase }: Props) {
  return (
    <section className="page">
      <h1 className="page-title">{title}</h1>
      <div className="empty">
        <p className="empty-title">Disponible en la Fase {phase}</p>
        <p className="empty-text">Esta sección se activa cuando se construya su parte del equipo de agentes.</p>
      </div>
    </section>
  )
}
