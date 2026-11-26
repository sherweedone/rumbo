export const STAGES = [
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
] as const

export type Stage = (typeof STAGES)[number]
