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
  CREATE INDEX idx_leads_stage ON leads(stage);`
]
