# Rumbo Fase 2: Búsqueda y puntaje. Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Radar busca ofertas en seis fuentes abiertas con los filtros del usuario, Brújula las puntúa contra el CV, y la sección Ofertas las muestra para preparar o descartar.

**Architecture:** Tres paquetes nuevos sobre la base de la Fase 1. `packages/sources` tiene un módulo por sitio con la misma interfaz y recibe `fetch` inyectado, así las pruebas usan fixtures y no tocan la red. `packages/agents` tiene Radar, Brújula y el filtro puro. `packages/db` guarda las ofertas. La app expone todo por IPC y la sección Ofertas lo muestra.

**Tech Stack:** TypeScript, Vitest, `fetch` nativo de Node 22, `fast-xml-parser` para el RSS, el stack de la Fase 1.

**Spec:** `docs/superpowers/specs/2026-11-26-rumbo-design.md`. Fase anterior: `docs/superpowers/plans/2026-11-26-rumbo-fase1-base.md`.

## Global Constraints

- Interfaz toda en español. Etapas y secciones iguales a la Fase 1.
- Fuentes de esta fase: GetOnBrd, RemoteOK, We Work Remotely, Greenhouse, Lever, Ashby. Nada de LinkedIn ni Indeed, eso es la Fase 4.
- Las pruebas nunca usan la red. Cada fuente se prueba con un fixture JSON o XML guardado.
- `User-Agent` de todas las peticiones: `Rumbo/0.2 (+https://github.com/sherweedone/rumbo)`.
- Máximo una petición por segundo por host. Tiempo máximo por petición: 15 000 ms.
- El fallo de una fuente no detiene a las demás. Se informa por fuente.
- Las descripciones se guardan como texto plano, sin HTML.
- RemoteOK exige enlazar a su página y nombrarlo como fuente. La oferta guarda su URL original y la interfaz muestra "vía Remote OK" con enlace.
- Brújula es determinista y local en esta fase. No usa modelo de IA.
- Datos solo en SQLite local. Sin mutación de objetos. Archivos de menos de 400 líneas. TDD.

## Review Focus

1. Fuente caída o con JSON roto: las otras fuentes siguen y el resumen marca el error. Test en Tarea 8.
2. La misma oferta en dos corridas: no se duplica y conserva su estado, por ejemplo descartada. Test en Tarea 5.
3. Oferta sin salario, sin fecha o sin país: no rompe el filtro ni el puntaje. Test en Tareas 6 y 7.
4. Descripción con HTML, entidades y scripts: se guarda como texto limpio. Test en Tarea 1.
5. Promover una oferta cuya URL ya es un lead: devuelve el lead existente sin error. Test en Tarea 5.

---

### Task 1: Paquete sources, tipos y utilidades

**Files:**
- Create: `packages/sources/package.json`, `tsconfig.json`, `src/types.ts`, `src/http.ts`, `src/html.ts`, `src/index.ts`
- Modify: `packages/db/src/shared.ts` (añadir `OfferInput`)
- Test: `packages/sources/src/html.test.ts`, `packages/sources/src/http.test.ts`

**Interfaces:**
- Produces (en `@rumbo/db/shared`): `type OfferInput = { source: string; externalId: string; url: string; applyUrl?: string; company: string; title: string; description: string; location?: string; country?: string; mode?: LeadMode; salaryMin?: number; salaryMax?: number; currency?: string; postedAt?: string; attribution?: string }`
- Produces (en `@rumbo/sources`):
  - `type SearchQuery = { keywords: string[]; countries: string[]; maxAgeDays?: number }`
  - `type SourceContext = { fetch: typeof fetch; boards: string[]; now: Date }`
  - `interface JobSource { id: string; label: string; needsBoards: boolean; fetchJobs(query: SearchQuery, ctx: SourceContext): Promise<OfferInput[]> }`
  - `htmlToText(html: string): string`
  - `createHttp(fetchImpl: typeof fetch, opts?: { minGapMs?: number; timeoutMs?: number }): { getJson<T>(url: string): Promise<T>; getText(url: string): Promise<string> }`

- [ ] **Step 1:** Tests: `htmlToText strips tags, scripts and styles and decodes entities`, `htmlToText keeps list items on separate lines`, `getJson sends the Rumbo user agent`, `getJson throws a readable error on non-200`, `createHttp waits at least minGapMs between calls to the same host`, `getJson aborts after timeoutMs`.
- [ ] **Step 2:** Correr `pnpm --filter @rumbo/sources test`. Esperado: FAIL.
- [ ] **Step 3:** Implementar `htmlToText` sin dependencias (reemplazos y decodificación de entidades comunes y numéricas). Implementar `createHttp` con control de hueco por host y `AbortController`. Crear el paquete como `@rumbo/sources` con `exports` hacia `src/index.ts`.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(sources): types, http and html utilities`.

### Task 2: Fuente GetOnBrd

**Files:**
- Create: `packages/sources/src/getonbrd.ts`, `src/fixtures/getonbrd.json`
- Test: `packages/sources/src/getonbrd.test.ts`

**Interfaces:**
- Consumes: `createHttp`, `htmlToText`, `JobSource` (Tarea 1).
- Produces: `export const getonbrd: JobSource` con `id: 'getonbrd'`, `needsBoards: false`.

Contrato de la API: `GET https://www.getonbrd.com/api/v0/search/jobs?query=<kw>&per_page=50&page=N`. Respuesta `{ data: [{ id, attributes: { title, description, remote, remote_modality, countries, min_salary, max_salary, published_at (segundos epoch), company, ... }, links: { public_url } }], meta: { total_pages } }`.

- [ ] **Step 1:** Tests con un fixture recortado de dos ofertas reales: `maps title, company, url, plain description and salary range`, `converts published_at seconds to ISO`, `maps remote true to mode remoto`, `queries once per keyword and de-duplicates by id`, `stops paging at total_pages or after 3 pages`, `returns [] for an empty data array`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar `getonbrd.fetchJobs`. `company` puede venir como relación anidada: leer `attributes.company.data.attributes.name` y caer a `"Empresa sin nombre"`. `currency: 'USD'`.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(sources): getonbrd`.

### Task 3: Fuentes RemoteOK y We Work Remotely

**Files:**
- Create: `packages/sources/src/remoteok.ts`, `src/weworkremotely.ts`, `src/fixtures/remoteok.json`, `src/fixtures/wwr.xml`
- Test: `packages/sources/src/remoteok.test.ts`, `packages/sources/src/weworkremotely.test.ts`

**Interfaces:**
- Produces: `remoteok: JobSource` (`id: 'remoteok'`), `weworkremotely: JobSource` (`id: 'weworkremotely'`), ambos `needsBoards: false`.

Contratos: RemoteOK `GET https://remoteok.com/api` devuelve un arreglo cuyo primer elemento es un aviso legal y el resto ofertas `{ id, slug, date, company, position, tags, description, location, salary_min, salary_max, apply_url, url }`. We Work Remotely `GET https://weworkremotely.com/categories/remote-programming-jobs.rss` devuelve RSS con `item { title ("Empresa: Cargo"), region, category, description (HTML escapado), pubDate, link }`.

- [ ] **Step 1:** Tests RemoteOK: `skips the legal notice element`, `maps position, company, tags into description and salary`, `sets mode remoto and attribution "Remote OK"`, `filters by keywords against position and tags`. Tests WWR: `splits "Empresa: Cargo" title`, `maps region to location and mode remoto`, `decodes escaped html description to plain text`, `parses pubDate to ISO`, `returns [] for an empty channel`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar ambas. RemoteOK filtra por palabras clave en el cliente. `attribution` de RemoteOK: `"Remote OK"`. WWR usa `fast-xml-parser`.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(sources): remoteok and weworkremotely`.

### Task 4: Fuentes Greenhouse, Lever y Ashby

**Files:**
- Create: `packages/sources/src/greenhouse.ts`, `lever.ts`, `ashby.ts`, `boards.ts`, fixtures por fuente
- Test: un `*.test.ts` por fuente

**Interfaces:**
- Produces: `greenhouse`, `lever`, `ashby: JobSource` con `needsBoards: true`. `ctx.boards` es la lista de tokens de empresa. `DEFAULT_BOARDS: { greenhouse: string[]; lever: string[]; ashby: string[] }` con valores verificados `['stripe']`, `['palantir']`, `['ashby']`.

Contratos: Greenhouse `GET https://boards-api.greenhouse.io/v1/boards/<token>/jobs?content=true` devuelve `{ jobs: [{ id, title, absolute_url, location: { name }, updated_at, first_published, company_name, content (HTML escapado) }] }`. Lever `GET https://api.lever.co/v0/postings/<company>?mode=json` devuelve un arreglo `{ id, text, hostedUrl, applyUrl, createdAt (ms), categories: { location, commitment, team }, workplaceType, descriptionPlain }`. Ashby `GET https://api.ashbyhq.com/posting-api/job-board/<name>?includeCompensation=true` devuelve `{ jobs: [{ id, title, jobUrl, applyUrl, location, isRemote, workplaceType, publishedAt, descriptionPlain }] }`.

- [ ] **Step 1:** Tests por fuente: `maps one posting to OfferInput`, `maps workplaceType hybrid/remote/onsite to mode`, `queries every board token and merges results`, `a failing board does not hide the others and is reported by throwing only if all fail`, `filters by keywords against title and description`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar las tres. `company` en Lever y Ashby sale del token del board. Greenhouse con `content=true` trae HTML escapado: decodificar y pasar por `htmlToText`.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(sources): greenhouse, lever and ashby`. Añadir `ALL_SOURCES: JobSource[]` y `getSource(id)` en `src/index.ts`.

### Task 5: Ofertas en la base de datos

**Files:**
- Modify: `packages/db/src/migrations.ts` (migración 6), `packages/db/src/index.ts`, `packages/db/src/shared.ts`
- Create: `packages/db/src/offers.ts`
- Test: `packages/db/src/offers.test.ts`

**Interfaces:**
- Consumes: `OfferInput`, `createLead`, `DuplicateLeadError`.
- Produces:
  - `type OfferStatus = 'new' | 'dismissed' | 'promoted'`
  - `type Offer = OfferInput & { id: number; fetchedAt: string; score?: number; reasons: string[]; status: OfferStatus; leadId?: number }`
  - `upsertOffers(db: Db, jobs: OfferInput[], now?: Date): { inserted: Offer[]; updated: number }` (clave única `source + externalId`; en una corrida repetida actualiza datos pero conserva `status`, `score` y `leadId`)
  - `setOfferScore(db: Db, id: number, score: number, reasons: string[]): void`
  - `listOffers(db: Db, filter?: { status?: OfferStatus; minScore?: number; query?: string; source?: string }): Offer[]` (orden: puntaje descendente y luego `postedAt` descendente, nulos al final)
  - `dismissOffer(db: Db, id: number): Offer`
  - `promoteOffer(db: Db, id: number): Lead` (crea el lead con empresa, cargo, URL, fuente, país, salario como texto, modalidad y puntaje; si la URL ya es un lead devuelve ese lead; marca la oferta `promoted`)
  - `countNewOffers(db: Db): number`

- [ ] **Step 1:** Tests: `upsertOffers inserts and returns the new offers`, `upsertOffers on a second run does not duplicate and keeps dismissed status and score`, `upsertOffers updates changed fields of an existing offer`, `listOffers orders by score then postedAt with nulls last`, `listOffers filters by status, minScore, query and source`, `promoteOffer creates a lead in Descubierta and marks the offer promoted`, `promoteOffer returns the existing lead when the url is already a lead`, `dismissOffer hides it from status new`, `countNewOffers counts only status new`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar con una migración que crea `offers` y un índice único. Guardar `reasons` como JSON. Cobertura de `offers.ts` mayor a 90 por ciento.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(db): offers`.

### Task 6: Filtro puro de ofertas

**Files:**
- Create: `packages/agents/package.json`, `tsconfig.json`, `src/filters.ts`, `src/index.ts`
- Test: `packages/agents/src/filters.test.ts`

**Interfaces:**
- Consumes: `OfferInput`, `Filters`.
- Produces: `matchesFilters(job: OfferInput, filters: Filters, now?: Date): { ok: true } | { ok: false; reason: string }` y `toSearchQuery(filters: Filters): SearchQuery`.

Reglas: `maxAgeDays` descarta ofertas más viejas; una oferta sin fecha pasa. `countries` solo descarta si el país de la oferta es conocido y no coincide, y una oferta remota sin país pasa. `modes` descarta si el modo es conocido y no está. `minSalary` descarta solo si hay salario máximo conocido por debajo; sin salario pasa. `exclude` descarta si aparece en título o descripción, sin distinguir mayúsculas ni tildes. `blockedCompanies` descarta por coincidencia exacta sin mayúsculas. `languages` no filtra en esta fase.

- [ ] **Step 1:** Tests, uno por regla y uno por su caso "dato desconocido pasa": `drops offers older than maxAgeDays`, `keeps an offer with no postedAt`, `drops a known country that does not match`, `keeps a remote offer with no country`, `drops a known mode not in filters.modes`, `drops when max salary is below minSalary`, `keeps an offer with no salary`, `drops on excluded word ignoring accents and case`, `drops blocked companies case-insensitively`, `toSearchQuery uses include as keywords`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar. La razón del descarte es una frase corta en español.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(agents): offer filters`.

### Task 7: Brújula

**Files:**
- Create: `packages/agents/src/brujula.ts`
- Test: `packages/agents/src/brujula.test.ts`

**Interfaces:**
- Consumes: `OfferInput`, `Filters`.
- Produces: `type Profile = { facts: string[]; filters: Filters }`, `scoreOffer(offer: OfferInput, profile: Profile, now?: Date): { score: number; reasons: string[] }`.

Puntaje de 0 a 100, entero y determinista: hasta 60 por cobertura de términos del perfil (palabras de los hechos activos, sin palabras vacías en español e inglés, mínimo 3 letras) presentes en título y descripción; 15 si el título contiene alguna palabra a incluir; 10 si la modalidad coincide con `filters.modes`; 10 si el salario máximo cubre `minSalary` y 5 si no hay dato; 5 si se publicó en los últimos 7 días. Una palabra excluida limita el puntaje a 20. `reasons` son frases en español, por ejemplo `Coincide con 7 de tus 12 habilidades` o `Contiene "php", que excluiste`.

- [ ] **Step 1:** Tests: `scores a close match higher than an unrelated offer`, `score is an integer between 0 and 100`, `same input gives the same score`, `an excluded word caps the score at 20 and explains why`, `reasons mention the number of matched skills`, `no facts gives a score driven only by filters and does not throw`, `offer without description, salary or date does not throw`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar. Lista de palabras vacías en un archivo aparte `stopwords.ts`.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(agents): brujula scoring`.

### Task 8: Radar

**Files:**
- Create: `packages/agents/src/radar.ts`
- Test: `packages/agents/src/radar.test.ts`

**Interfaces:**
- Consumes: `JobSource`, `matchesFilters`, `toSearchQuery`, `scoreOffer`, `upsertOffers`, `setOfferScore`, `getBaseCv`, `getFilters`.
- Produces:
  - `type RadarEvent = { source: string; state: 'start' | 'done' | 'error'; found?: number; kept?: number; error?: string }`
  - `type RadarSummary = { perSource: Record<string, { found: number; kept: number; error?: string }>; inserted: number }`
  - `runRadar(db: Db, opts: { sources: JobSource[]; boards: Record<string, string[]>; fetch?: typeof fetch; now?: Date; onProgress?: (e: RadarEvent) => void }): Promise<RadarSummary>`

Flujo: lee filtros y CV base de la base de datos, consulta todas las fuentes en paralelo, descarta con `matchesFilters`, guarda con `upsertOffers`, puntúa solo las ofertas nuevas con Brújula.

- [ ] **Step 1:** Tests con fuentes falsas: `runs all sources and stores filtered offers with scores`, `a source that throws is reported and the others still store`, `reports progress start and done per source`, `a second run does not duplicate offers`, `does not store offers the filters drop but counts them in found`, `works with no base cv`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar con `Promise.allSettled`.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(agents): radar`.

### Task 9: IPC, progreso y badge del Dock

**Files:**
- Modify: `apps/desktop/src/shared/api.ts`, `src/main/ipc.ts`, `src/main/index.ts`, `src/preload/index.ts`, `packages/db/src/settings.ts`
- Create: `apps/desktop/src/main/radarService.ts`, `src/main/badge.ts`
- Test: `apps/desktop/src/main/radarService.test.ts`, `src/main/badge.test.ts`

**Interfaces:**
- Consumes: todo lo anterior.
- Produces en `RumboApi`: `offers.list(filter)`, `offers.dismiss(id)`, `offers.promote(id)`, `radar.run()` que devuelve `RadarSummary`, `radar.onProgress(cb): () => void`, `settings.getBoards()`, `settings.saveBoards(b)`. En `@rumbo/db`: `getBoards(db): Record<string, string[]>` (por defecto `DEFAULT_BOARDS`) y `saveBoards(db, boards)` que limpia y quita duplicados.
- `badgeText(n: number): string` devuelve `''` para 0 y `'99+'` sobre 99.

- [ ] **Step 1:** Tests: `radar:run returns the summary and rejects a second concurrent run with a Spanish message`, `progress events are forwarded to the sender`, `getBoards returns defaults on a fresh db and saveBoards roundtrips and de-duplicates`, `badgeText hides zero and caps at 99+`, `offers:promote returns the lead`, `offers:dismiss rejects an unknown id`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar. `radarService` guarda un indicador de corrida activa. El proceso principal actualiza `app.dock.setBadge(badgeText(countNewOffers(db)))` al terminar una corrida y tras promover o descartar. `fetch` real con `createHttp` en producción.
- [ ] **Step 4:** Correr. Esperado: PASS. `pnpm --filter @rumbo/desktop build` sin errores y sin `require(` en el bundle del renderer.
- [ ] **Step 5:** Commit `feat(desktop): radar ipc and dock badge`.

### Task 10: Sección Ofertas

**Files:**
- Create: `apps/desktop/src/renderer/offers/OffersPage.tsx`, `OfferList.tsx`, `OfferPreview.tsx`, `useOffers.ts`, `offers.css`
- Modify: `apps/desktop/src/renderer/App.tsx`, `routes.ts` (Ofertas pasa a fase 2 real), paleta de comandos
- Test: `apps/desktop/src/renderer/offers/OffersPage.test.tsx`

**Interfaces:**
- Consumes: `window.rumbo.offers`, `window.rumbo.radar`.

Diseño: lista a la izquierda con puntaje, cargo, empresa, fuente y antigüedad; vista previa a la derecha con descripción, razones del puntaje, enlace a la oferta original y los botones "Preparar" y "Descartar". Filtros por puntaje mínimo, fuente y texto. `J` y `K` mueven la selección, `P` prepara y `X` descarta. Estado vacío con botón "Buscar ofertas" si no hay ninguna.

- [ ] **Step 1:** Tests: `shows the empty state with a Buscar ofertas button`, `lists offers ordered by score and shows the score`, `selecting an offer shows description, reasons and the original link`, `Preparar calls offers.promote and removes the offer from the list`, `Descartar calls offers.dismiss and removes it`, `J and K move the selection and P prepares the selected offer`, `an offer from remoteok shows "vía Remote OK" with a link to remoteok.com`, `min score filter hides lower scores`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar. Tras preparar, el lead aparece en el CRM en la etapa Descubierta.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(ui): offers page`.

### Task 11: Buscar ahora y fuentes

**Files:**
- Create: `apps/desktop/src/renderer/offers/RadarBar.tsx`, `SourcesDialog.tsx`
- Modify: `OffersPage.tsx`
- Test: `apps/desktop/src/renderer/offers/RadarBar.test.tsx`

- [ ] **Step 1:** Tests: `Buscar ahora calls radar.run and disables itself while running`, `shows per-source progress and a Spanish error for a failed source`, `after finishing shows how many new offers were found and reloads the list`, `the sources dialog lists the six sources and saves the boards textarea per source`, `Esc closes the sources dialog without closing anything else`.
- [ ] **Step 2:** Correr. Esperado: FAIL.
- [ ] **Step 3:** Implementar la barra con una fila por fuente (estado, encontradas, conservadas) y el diálogo de fuentes con un campo por fuente que usa boards. Reutilizar `useEscapeLayer`.
- [ ] **Step 4:** Correr. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(ui): radar bar and sources dialog`.

### Task 12: Prueba en vivo, README y cierre

**Files:**
- Create: `packages/sources/scripts/live-check.ts`
- Modify: `README.md`, `packages/sources/package.json` (script `live`)

- [ ] **Step 1:** Escribir `live-check.ts`: llama a cada fuente real con la palabra clave `developer` y limita a una página, imprime cuántas ofertas devolvió y la primera.
- [ ] **Step 2:** Correr `pnpm --filter @rumbo/sources live`. Esperado: las seis fuentes devuelven al menos una oferta. Anotar cualquier cambio de contrato como ruling.
- [ ] **Step 3:** Actualizar el README: Fase 2 hecha, fuentes, atribución a Remote OK y cómo añadir boards.
- [ ] **Step 4:** Correr `pnpm test`, `tsc --noEmit` en los cuatro paquetes y cobertura de `packages/db`, `packages/sources` y `packages/agents` mayor a 80 por ciento.
- [ ] **Step 5:** Commit `docs: phase 2 readme`. Compilar `pnpm dist` y abrir la app empaquetada.
