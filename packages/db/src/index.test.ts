import { describe, expect, it } from 'vitest'
import { STAGES } from './index'

describe('STAGES', () => {
  it('exports STAGES in design order', () => {
    expect(STAGES).toEqual([
      'Descubierta',
      'Preparada',
      'Enviada',
      'Vista',
      'Respuesta',
      'Entrevista',
      'Oferta',
      'Contratado',
      'Rechazada',
      'Sin respuesta'
    ])
  })
})
