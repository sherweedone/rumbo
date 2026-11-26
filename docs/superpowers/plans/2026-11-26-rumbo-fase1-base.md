# Rumbo Fase 1: Base. Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Una app Electron instalable que abre con CRM funcional (tabla, kanban, detalle), carga de CV con banco de hechos, filtros guardados y paleta de comandos.

**Architecture:** Monorepo pnpm. `packages/db` es TypeScript puro sobre SQLite y concentra la lógica del CRM. `apps/desktop` es Electron con proceso principal que expone un puente IPC tipado y un renderer React. Los agentes llegan en fases siguientes y reutilizan `packages/db`.

**Tech Stack:** pnpm, TypeScript, electron-vite, React, better-sqlite3, Vitest, @dnd-kit/core, cmdk, zustand, pdf-parse, mammoth, electron-builder.

**Spec:** `docs/superpowers/specs/2026-11-26-rumbo-design.md`

## Global Constraints

- Nombre de la app: Rumbo. Interfaz toda en español.
- Etapas del CRM, en este orden y con estos nombres: Descubierta, Preparada, Enviada, Vista, Respuesta, Entrevista, Oferta, Contratado, Rechazada, Sin respuesta.
- Secciones de la barra lateral, en este orden: Inicio, Ofertas, Agentes, CRM, CVs, Correo, Ajustes.
- Datos solo en SQLite local. Nada sale del Mac.
- Modo claro y oscuro. Contraste AA. Todo navegable con teclado.
- Paleta de comandos con Cmd+K.
- Licencia MIT. Todo el código con TDD y archivos bajo 400 líneas.
- Sin mutación de objetos. Las funciones devuelven copias nuevas.

## Review Focus

1. Dos leads con la misma URL de oferta: debe rechazar el segundo con `DuplicateLeadError`. Test en Tarea 2.
2. PDF escaneado sin texto: debe avisar "no se pudo leer texto" y no guardar un CV vacío. Test en Tarea 9.
3. Mover un lead a una etapa anterior: se permite y queda en la línea de tiempo. Test en Tarea 3.
4. Nombres de empresa muy largos o con emoji: no rompen la tarjeta del kanban. Test en Tarea 7.
5. Base de datos vacía: cada vista muestra un estado vacío con acción sugerida. Test en Tarea 6.

---

### Task 1: Monorepo y ventana base

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.gitignore`, `LICENSE`
- Create: `apps/desktop/` con plantilla electron-vite React TypeScript
- Create: `packages/db/package.json`, `packages/db/src/index.ts`
- Test: `packages/db/src/index.test.ts`

**Interfaces:**
- Produces: scripts raíz `pnpm dev`, `pnpm test`, `pnpm build`.

- [ ] **Step 1:** Escribir test `exports STAGES in design order` que afirma que `STAGES` es exactamente las diez etapas de Global Constraints.
- [ ] **Step 2:** Correr `pnpm --filter @rumbo/db test`. Esperado: FAIL, `STAGES` no existe.
- [ ] **Step 3:** Crear el monorepo, la plantilla electron-vite y `export const STAGES: readonly Stage[]` con `type Stage` en `packages/db/src/index.ts`. Licencia MIT con el año 2026.
- [ ] **Step 4:** Correr `pnpm test`. Esperado: PASS. Correr `pnpm dev`. Esperado: abre una ventana con el texto "Rumbo".
- [ ] **Step 5:** `git init`, commit `chore: scaffold monorepo`.

### Task 2: Esquema y leads

**Files:**
- Create: `packages/db/src/db.ts`, `packages/db/src/migrations.ts`, `packages/db/src/leads.ts`
- Test: `packages/db/src/leads.test.ts`

**Interfaces:**
- Produces:
  - `openDb(path: string): Db` (`:memory:` permitido, migra al abrir)
  - `type NewLead = { company: string; title: string; url: string; source: string; country?: string; salary?: string; mode?: 'remoto'|'hibrido'|'presencial'; score?: number; cvVersionId?: number }`
  - `type Lead = NewLead & { id: number; stage: Stage; createdAt: string; updatedAt: string }`
  - `createLead(db: Db, input: NewLead): Lead` (etapa inicial Descubierta)
  - `getLead(db: Db, id: number): Lead | undefined`
  - `listLeads(db: Db, filter?: { stage?: Stage; query?: string }): Lead[]`
  - `class DuplicateLeadError extends Error`

- [ ] **Step 1:** Tests: `createLead stores lead in Descubierta`, `createLead rejects duplicate url with DuplicateLeadError`, `listLeads filters by stage and by query on company or title`, `openDb migrates twice without error`.
- [ ] **Step 2:** Correr los tests. Esperado: FAIL.
- [ ] **Step 3:** Implementar con better-sqlite3. Tabla `leads` con índice único en `url`. Fechas en ISO UTC. Migraciones numeradas en una tabla `schema_version`.
- [ ] **Step 4:** Correr los tests. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(db): schema and leads repository`.

### Task 3: Etapas, línea de tiempo y métricas

**Files:**
- Create: `packages/db/src/events.ts`, `packages/db/src/metrics.ts`
- Test: `packages/db/src/events.test.ts`, `packages/db/src/metrics.test.ts`

**Interfaces:**
- Consumes: `createLead`, `getLead` (Tarea 2).
- Produces:
  - `type LeadEvent = { id: number; leadId: number; kind: 'stage'|'note'; from?: Stage; to?: Stage; text?: string; at: string }`
  - `moveLead(db: Db, id: number, to: Stage, at?: Date): Lead`
  - `addNote(db: Db, id: number, text: string, at?: Date): LeadEvent`
  - `getTimeline(db: Db, id: number): LeadEvent[]` (orden cronológico)
  - `type Metrics = { total: number; byStage: Record<Stage, number>; responseRate: number; avgDaysToResponse: number | null; bySource: Record<string, { sent: number; responded: number }> }`
  - `computeMetrics(db: Db): Metrics`

- [ ] **Step 1:** Tests: `moveLead records a stage event with from and to`, `moveLead allows moving backwards and keeps both events`, `addNote appears in timeline in order`, `responseRate counts leads that reached Respuesta or later over leads that reached Enviada`, `avgDaysToResponse is null with no responses`, `metrics are zero-safe on empty db`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar. `moveLead` y el evento van en una sola transacción. "Respuesta o más" son Respuesta, Entrevista, Oferta, Contratado.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(db): timeline and metrics`.

### Task 4: Puente IPC tipado

**Files:**
- Create: `apps/desktop/src/shared/api.ts`, `apps/desktop/src/main/ipc.ts`, `apps/desktop/src/preload/index.ts`
- Test: `apps/desktop/src/main/ipc.test.ts`

**Interfaces:**
- Consumes: todo `packages/db`.
- Produces: `type RumboApi` con `leads.list(filter)`, `leads.create(input)`, `leads.move(id, to)`, `leads.addNote(id, text)`, `leads.timeline(id)`, `metrics.get()`. En el renderer: `window.rumbo: RumboApi`.

- [ ] **Step 1:** Test `registerIpc routes leads.move to moveLead and returns the lead`, con una base en memoria y un `ipcMain` simulado.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar `registerIpc(ipcMain, db)` y el preload con `contextBridge`. `contextIsolation` activo y `nodeIntegration` apagado.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(desktop): typed ipc bridge`.

### Task 5: Shell, navegación y tema

**Files:**
- Create: `apps/desktop/src/renderer/App.tsx`, `Sidebar.tsx`, `theme.css`, `routes.ts`
- Test: `apps/desktop/src/renderer/Sidebar.test.tsx`

**Interfaces:**
- Produces: `SECTIONS: readonly { id: string; label: string; key: string }[]` en el orden de Global Constraints. Atajos Cmd+1 a Cmd+7.

- [ ] **Step 1:** Tests: `Sidebar renders the seven sections in order`, `Cmd+4 navigates to CRM`, `theme toggles dark class on root and persists`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar con tokens CSS para claro y oscuro, foco visible y pantallas vacías para Inicio, Ofertas, Agentes, Correo y Ajustes con texto "Disponible en la Fase N".
- [ ] **Step 4:** Correr. Esperado: PASS. Revisar visualmente con `pnpm dev`.
- [ ] **Step 5:** Commit `feat(ui): app shell and theme`.

### Task 6: CRM en tabla

**Files:**
- Create: `apps/desktop/src/renderer/crm/LeadTable.tsx`, `crm/useLeads.ts`, `crm/CrmPage.tsx`
- Test: `apps/desktop/src/renderer/crm/LeadTable.test.tsx`

**Interfaces:**
- Consumes: `window.rumbo.leads.list` (Tarea 4).
- Produces: `CrmPage` con conmutador Tabla/Kanban y barra de búsqueda y filtro por etapa.

- [ ] **Step 1:** Tests: `shows empty state with "Aún no hay postulaciones" and a create button when no leads`, `filters rows by search text`, `sorts by column on header click`, `Enter on a row opens detail`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar la tabla con teclado (flechas, Enter) y botón "Nuevo lead" con formulario para crear a mano.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(crm): table view`.

### Task 7: CRM en kanban

**Files:**
- Create: `apps/desktop/src/renderer/crm/Kanban.tsx`, `crm/LeadCard.tsx`
- Test: `apps/desktop/src/renderer/crm/Kanban.test.tsx`

**Interfaces:**
- Consumes: `leads.move` (Tarea 4).

- [ ] **Step 1:** Tests: `renders one column per stage with counts`, `dropping a card on a column calls leads.move with that stage`, `card truncates a 200-character company name and an emoji name without overflow`, `Alt+Right moves the focused card to the next stage`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar con @dnd-kit. Movimiento optimista que revierte si el IPC falla y muestra un aviso.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(crm): kanban`.

### Task 8: Detalle del lead

**Files:**
- Create: `apps/desktop/src/renderer/crm/LeadDrawer.tsx`, `crm/Timeline.tsx`
- Test: `apps/desktop/src/renderer/crm/LeadDrawer.test.tsx`

- [ ] **Step 1:** Tests: `drawer shows company, title, link and current stage`, `timeline lists stage changes and notes in order`, `adding a note appends it without reload`, `Esc closes the drawer and returns focus to the row`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar el panel lateral con selector de etapa, notas y enlace que abre el navegador del sistema.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(crm): lead drawer`.

### Task 9: CV base y banco de hechos

**Files:**
- Create: `packages/db/src/cv.ts`, `apps/desktop/src/main/cvImport.ts`, `apps/desktop/src/renderer/cv/CvPage.tsx`
- Test: `packages/db/src/cv.test.ts`, `apps/desktop/src/main/cvImport.test.ts`

**Interfaces:**
- Produces:
  - `extractText(path: string): Promise<string>` (pdf, docx, txt; lanza `NoTextError` si no hay texto)
  - `proposeFacts(text: string): string[]` (una línea con contenido por viñeta u oración, sin duplicados)
  - `saveBaseCv(db: Db, text: string, facts: string[]): { id: number }`
  - `getBaseCv(db: Db): { id: number; text: string; facts: Fact[] } | undefined`
  - `type Fact = { id: number; text: string; enabled: boolean }`

- [ ] **Step 1:** Tests: `extractText reads a txt and a docx fixture`, `extractText throws NoTextError for an image-only pdf`, `proposeFacts splits bullets and drops duplicates`, `saveBaseCv then getBaseCv roundtrips facts`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar con pdf-parse y mammoth. La página de CVs permite arrastrar un archivo, editar, desactivar o añadir hechos, y muestra el error de `NoTextError` en español.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(cv): base cv and facts bank`.

### Task 10: Paleta de comandos y atajos

**Files:**
- Create: `apps/desktop/src/renderer/palette/CommandPalette.tsx`, `palette/commands.ts`
- Test: `apps/desktop/src/renderer/palette/CommandPalette.test.tsx`

**Interfaces:**
- Produces: `buildCommands(ctx): Command[]` con navegar a cada sección, nuevo lead, cambiar tema y buscar lead por empresa.

- [ ] **Step 1:** Tests: `Cmd+K opens and Esc closes`, `typing "crm" lists Ir a CRM first`, `choosing a lead result opens its drawer`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar con cmdk.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(ui): command palette`.

### Task 11: Onboarding y filtros

**Files:**
- Create: `packages/db/src/settings.ts`, `apps/desktop/src/renderer/onboarding/Onboarding.tsx`
- Test: `packages/db/src/settings.test.ts`, `apps/desktop/src/renderer/onboarding/Onboarding.test.tsx`

**Interfaces:**
- Produces:
  - `type Filters = { countries: string[]; modes: ('remoto'|'hibrido'|'presencial')[]; languages: string[]; minSalary?: number; level?: string; include: string[]; exclude: string[]; blockedCompanies: string[]; maxAgeDays?: number; easyApplyOnly: boolean }`
  - `getFilters(db: Db): Filters`, `saveFilters(db: Db, f: Filters): Filters`

- [ ] **Step 1:** Tests: `getFilters returns defaults on a fresh db`, `saveFilters roundtrips`, `onboarding step 1 blocks Next until a CV is saved`, `steps 3 to 5 show Disponible en la Fase 2/4/5 and can be skipped`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar los cinco pasos del diseño. Se muestra solo en el primer arranque.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat: onboarding and filters`.

### Task 12: Empaquetado, README y GitHub

**Files:**
- Create: `electron-builder.yml`, `README.md`, `CONTRIBUTING.md`
- Modify: `package.json` (script `pnpm dist`)

- [ ] **Step 1:** Escribir README con qué es Rumbo, estado por fases, cómo correrlo y el aviso de riesgo sobre LinkedIn e Indeed.
- [ ] **Step 2:** Correr `pnpm test`. Esperado: todo PASS, cobertura de `packages/db` al menos 80%.
- [ ] **Step 3:** Correr `pnpm dist`. Esperado: genera un `.dmg` en `apps/desktop/dist`. Abrirlo y arrastrar Rumbo al Dock.
- [ ] **Step 4:** Commit `docs: readme and packaging`.
- [ ] **Step 5:** Con tu aprobación, crear el repositorio en GitHub y hacer push.
