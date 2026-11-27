export const MIGRATIONS: readonly string[] = [
  `CREATE TABLE leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company TEXT NOT NULL,
    title TEXT NOT NULL,
    url TEXT NOT NULL UNIQUE,
    source TEXT NOT NULL,
    country TEXT,
    salary TEXT,
    mode TEXT,
    score INTEGER,
    cv_version_id INTEGER,
    stage TEXT NOT NULL DEFAULT 'Descubierta',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX idx_leads_stage ON leads(stage);`,
  `CREATE TABLE lead_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    from_stage TEXT,
    to_stage TEXT,
    text TEXT,
    at TEXT NOT NULL
  );
  CREATE INDEX idx_events_lead ON lead_events(lead_id, at);`,
  `CREATE TABLE base_cv (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE cv_facts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cv_id INTEGER NOT NULL REFERENCES base_cv(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    position INTEGER NOT NULL
  );`,
  `CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );`,
  `CREATE TABLE offers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT NOT NULL,
    external_id TEXT NOT NULL,
    url TEXT NOT NULL,
    apply_url TEXT,
    company TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    location TEXT,
    country TEXT,
    mode TEXT,
    salary_min REAL,
    salary_max REAL,
    currency TEXT,
    posted_at TEXT,
    attribution TEXT,
    fetched_at TEXT NOT NULL,
    score INTEGER,
    reasons TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'new',
    lead_id INTEGER REFERENCES leads(id) ON DELETE SET NULL,
    UNIQUE (source, external_id)
  );
  CREATE INDEX idx_offers_status ON offers(status, score);`,
  `ALTER TABLE offers ADD COLUMN salary_period TEXT;`
]
