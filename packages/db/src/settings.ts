import type { Db } from './db'
import type { LeadMode } from './leads'
import { DEFAULT_BOARDS, type Boards } from './shared'

export type Filters = {
  countries: string[]
  modes: LeadMode[]
  languages: string[]
  minSalary?: number
  level?: string
  include: string[]
  exclude: string[]
  blockedCompanies: string[]
  maxAgeDays?: number
  easyApplyOnly: boolean
}

const DEFAULT_FILTERS: Filters = {
  countries: [],
  modes: [],
  languages: [],
  include: [],
  exclude: [],
  blockedCompanies: [],
  easyApplyOnly: false
}

const MODES: readonly LeadMode[] = ['remoto', 'hibrido', 'presencial']

function readSetting(db: Db, key: string): string | undefined {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined
  return row?.value
}

function writeSetting(db: Db, key: string, value: string): void {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, value)
}

function cleanList(list: readonly string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of list) {
    const v = raw.trim()
    const k = v.toLowerCase()
    if (v && !seen.has(k)) {
      seen.add(k)
      out.push(v)
    }
  }
  return out
}

export function normalizeFilters(f: Filters): Filters {
  return {
    countries: cleanList(f.countries),
    modes: f.modes.filter((m, i) => MODES.includes(m) && f.modes.indexOf(m) === i),
    languages: cleanList(f.languages),
    ...(f.minSalary !== undefined && Number.isFinite(f.minSalary) && f.minSalary > 0 && { minSalary: f.minSalary }),
    ...(f.level?.trim() && { level: f.level.trim() }),
    include: cleanList(f.include),
    exclude: cleanList(f.exclude),
    blockedCompanies: cleanList(f.blockedCompanies),
    ...(f.maxAgeDays !== undefined && Number.isFinite(f.maxAgeDays) && f.maxAgeDays > 0 && { maxAgeDays: f.maxAgeDays }),
    easyApplyOnly: f.easyApplyOnly === true
  }
}

export function getFilters(db: Db): Filters {
  const raw = readSetting(db, 'filters')
  return raw ? { ...DEFAULT_FILTERS, ...(JSON.parse(raw) as Partial<Filters>) } : { ...DEFAULT_FILTERS }
}

export function saveFilters(db: Db, f: Filters): Filters {
  const clean = normalizeFilters(f)
  writeSetting(db, 'filters', JSON.stringify(clean))
  return getFilters(db)
}

export function isOnboarded(db: Db): boolean {
  return readSetting(db, 'onboarded') === '1'
}

export function completeOnboarding(db: Db): void {
  writeSetting(db, 'onboarded', '1')
}

const TOKEN = /^[A-Za-z0-9._-]+$/

export function getBoards(db: Db): Boards {
  const raw = readSetting(db, 'boards')
  if (!raw) return { greenhouse: [...DEFAULT_BOARDS.greenhouse], lever: [...DEFAULT_BOARDS.lever], ashby: [...DEFAULT_BOARDS.ashby] }
  const saved = JSON.parse(raw) as Partial<Boards>
  return { greenhouse: saved.greenhouse ?? [], lever: saved.lever ?? [], ashby: saved.ashby ?? [] }
}

export function saveBoards(db: Db, boards: Boards): Boards {
  const clean = (list: readonly string[]) => cleanList(list).filter((t) => TOKEN.test(t))
  const next: Boards = { greenhouse: clean(boards.greenhouse ?? []), lever: clean(boards.lever ?? []), ashby: clean(boards.ashby ?? []) }
  writeSetting(db, 'boards', JSON.stringify(next))
  return getBoards(db)
}
