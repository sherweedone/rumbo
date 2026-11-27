import { useEffect, useRef } from 'react'

// Solo la capa más reciente (diálogo, panel) reacciona a Esc. Si otra librería ya lo
// atendió (la paleta), `defaultPrevented` lo avisa y no hacemos nada.
const layers: symbol[] = []

// Hay un diálogo o panel abierto. Los atajos de teclado de las páginas deben quedarse quietos.
export const hasOpenLayer = (): boolean => layers.length > 0

export function useEscapeLayer(onEscape: () => void): void {
  const handler = useRef(onEscape)
  handler.current = onEscape

  useEffect(() => {
    const id = Symbol('escape-layer')
    layers.push(id)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      if (layers[layers.length - 1] !== id) return
      handler.current()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      const i = layers.indexOf(id)
      if (i >= 0) layers.splice(i, 1)
    }
  }, [])
}
