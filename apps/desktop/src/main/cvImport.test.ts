import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { NoTextError, extractText, importCv, proposeFacts } from './cvImport'

const fx = (name: string) => join(__dirname, 'fixtures', name)

describe('extractText', () => {
  it('reads a txt and a docx fixture', async () => {
    expect(await extractText(fx('cv.txt'))).toContain('Ana Pérez')
    expect(await extractText(fx('cv.docx'))).toContain('Diseñé el sistema de reservas de Zeta')
  })

  it('throws NoTextError for an image-only pdf', async () => {
    await expect(extractText(fx('scanned.pdf'))).rejects.toBeInstanceOf(NoTextError)
  })

  it('throws a clear error for an unsupported extension', async () => {
    await expect(extractText(fx('../ipc.test.ts'))).rejects.toThrow(/formato/i)
  })
})

describe('proposeFacts', () => {
  it('splits bullets and drops duplicates', () => {
    const facts = proposeFacts('- Lideré un equipo de 5 personas en Acme\n• Construí una API en Node.js\n• lideré un equipo de 5 personas en acme\nHabilidades')
    expect(facts).toEqual(['Lideré un equipo de 5 personas en Acme', 'Construí una API en Node.js'])
  })

  it('splits a long line into sentences', () => {
    const long = 'Implementé el módulo de pagos con Stripe y pruebas de integración completas. ' + 'Migré la base de datos a PostgreSQL sin tiempo de inactividad para los usuarios. '.repeat(2)
    expect(proposeFacts(long).length).toBeGreaterThanOrEqual(2)
  })
})

describe('importCv', () => {
  it('returns ok with text and facts for a txt', async () => {
    const r = await importCv(fx('cv.txt'))
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.facts).toContain('Construí una API en Node.js para pagos')
  })

  it('returns a readable error and no CV for a scanned pdf', async () => {
    const r = await importCv(fx('scanned.pdf'))
    expect(r).toEqual({ ok: false, code: 'no-text', message: expect.stringMatching(/no se pudo leer texto/i) })
  })
})

describe('importCv limits', () => {
  it('rejects an unsupported extension before touching the file', async () => {
    const r = await importCv('/nonexistent/video.mov')
    expect(r).toMatchObject({ ok: false, code: 'unsupported' })
  })

  it('rejects files over 10 MB without reading them', async () => {
    const path = join(mkdtempSync(join(tmpdir(), 'rumbo-')), 'big.txt')
    writeFileSync(path, Buffer.alloc(11 * 1024 * 1024, 97))
    const r = await importCv(path)
    expect(r).toMatchObject({ ok: false, code: 'too-large', message: expect.stringMatching(/demasiado grande/i) })
  })
})
