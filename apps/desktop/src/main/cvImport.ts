import { readFile, stat } from 'node:fs/promises'
import { extname } from 'node:path'
import mammoth from 'mammoth'
import { PDFParse } from 'pdf-parse'

export class NoTextError extends Error {
  constructor() {
    super('No se pudo leer texto de este archivo. Si es un PDF escaneado, expórtalo con texto o pega el contenido en un .txt.')
    this.name = 'NoTextError'
  }
}

export type { ImportResult } from '../shared/api'
import type { ImportResult } from '../shared/api'

const SUPPORTED = ['.txt', '.md', '.pdf', '.docx']
const MAX_BYTES = 10 * 1024 * 1024

export class FileTooLargeError extends Error {
  constructor() {
    super('El archivo es demasiado grande. El máximo son 10 MB.')
    this.name = 'FileTooLargeError'
  }
}

async function pdfText(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: new Uint8Array(buffer) })
  try {
    return (await parser.getText()).text.replace(/^-- \d+ of \d+ --$/gm, '')
  } finally {
    await parser.destroy()
  }
}

export async function extractText(path: string): Promise<string> {
  const ext = extname(path).toLowerCase()
  if (!SUPPORTED.includes(ext)) {
    throw new Error(`Formato no soportado: ${ext || 'sin extensión'}. Usa PDF, DOCX o TXT.`)
  }
  if ((await stat(path)).size > MAX_BYTES) throw new FileTooLargeError()
  const buffer = await readFile(path)
  let text: string
  if (ext === '.txt' || ext === '.md') text = buffer.toString('utf8')
  else if (ext === '.pdf') text = await pdfText(buffer)
  else if (ext === '.docx') text = (await mammoth.extractRawText({ buffer })).value
  else throw new Error(`Formato no soportado: ${ext || 'sin extensión'}. Usa PDF, DOCX o TXT.`)
  if (text.trim().length === 0) throw new NoTextError()
  return text
}

const BULLET = /^[\s\-*•·▪–—]+/
const MIN_FACT_LENGTH = 12
const LONG_LINE = 200

export function proposeFacts(text: string): string[] {
  const seen = new Set<string>()
  const facts: string[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(BULLET, '').trim()
    const pieces = line.length > LONG_LINE ? line.split(/(?<=[.!?])\s+/) : [line]
    for (const piece of pieces.map((p) => p.trim())) {
      const key = piece.toLowerCase()
      if (piece.length < MIN_FACT_LENGTH || !/\p{L}/u.test(piece) || seen.has(key)) continue
      seen.add(key)
      facts.push(piece)
    }
  }
  return facts
}

export async function importCv(path: string): Promise<ImportResult> {
  try {
    const text = await extractText(path)
    return { ok: true, text, facts: proposeFacts(text) }
  } catch (e) {
    if (e instanceof NoTextError) return { ok: false, code: 'no-text', message: e.message }
    if (e instanceof FileTooLargeError) return { ok: false, code: 'too-large', message: e.message }
    const message = e instanceof Error ? e.message : String(e)
    return { ok: false, code: /formato/i.test(message) ? 'unsupported' : 'read', message }
  }
}
