import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sources(path)
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) && name !== 'test-utils.ts' ? [path] : []
  })
}

describe('renderer bundle safety', () => {
  it('never imports runtime values from the sqlite entry of @rumbo/db', () => {
    const offenders = sources(__dirname).filter((file) => {
      const code = readFileSync(file, 'utf8')
      const imports = code.match(/^import\s+(?!type\b)[^;]*?from\s+'@rumbo\/db';?$/gm) ?? []
      return imports.some((line) => !/^import\s+type\b/.test(line) && /\{[^}]*\b(?!type\b)\w+/.test(line.replace(/type\s+\w+,?\s*/g, '')))
    })
    expect(offenders.map((f) => f.replace(__dirname, ''))).toEqual([])
  })
})
