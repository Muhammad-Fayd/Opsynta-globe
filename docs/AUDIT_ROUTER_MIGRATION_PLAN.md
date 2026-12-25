# OPSYNTA Globe — Audit & ROUTER Migration Plan

Date: 2026-12-25 · Auditor note: audit-only pass first (per explicit request),
then Pass 1 rebrand implemented on a **local** branch. No production resource
(deployed site, remote branch, tag push, database) was modified.

## 0. Safe checkpoint

| Item | Value |
|---|---|
| Checkpoint tag (local only, **not pushed**) | `audit-checkpoint-2026-12-25` |
| Points at | `222545e040684a4f6fdb304c2965f2f9ce3fcb3c` (= `HEAD` = `origin/main` at audit time) |
| Remote | `https://github.com/Muhammad-Fayd/Opsynta-globe.git`, branch `main` |
| Working branch for transformation | `router-transformation` (local, branched from the checkpoint tag) |
| Tree state at audit start | clean, `main...origin/main` in sync |

Rollback at any time: `git checkout main` (checkpoint) or
`git checkout audit-checkpoint-2026-12-25`. Nothing on `main` or the remote
changes until an explicit approval to merge/push is given.

## 1. Stack & dependencies (`package.json`)

- React 18.3 + ReactDOM, TypeScript 5.6, Vite 5.4 (`@vitejs/plugin-react`).
- 3D: `globe.gl` 2.34 + `three` 0.187 + `three-conic-polygon-geometry`,
  `three-geojson-geometry`.
- In-browser PDF text extraction: `pdfjs-dist` 4.8 (lazy-loaded chunk).
- **No** router library, **no** state library, **no** data-fetching library,
  **no** UI kit, **no** Supabase/Postgres/SQLite client (verified by grep over
  `src/`), **no** auth library.
- Font: Google Sans, self-hosted Regular 400 (`public/fonts/GoogleSans.ttf`,
  `@font-face` in `global.css`); `@fontsource/outfit` removed 2026-12-25.
- Tests are dependency-light custom harnesses in `tests/` (run via esbuild
  bundle + Node, see `tests/data.test.ts`); last full run before this audit:
  188/188 data + 19/19 URL-security.

## 2. Architecture map

```
index.html -> src/main.tsx -> src/App.tsx (shell)
  ├─ IconRail (left rail nav)          ├─ GlobeView (3D) / FlatMap (2D)
  ├─ Header (search, KPIs, lang, menu) ├─ HUD: StatColumn, ActivitiesPanel,
  │                                     │   ViewControls, TransitFloat,
  │                                     │   Legend, CommandBar
  ├─ QuickInput -> ReviewModal        (intake pipeline)
  ├─ Panels: Records / Rates / Companies / Fertilizer (+3 sub-sections)
  └─ Toasts + undo
State: services/store.ts (singleton)  <- hooks/useStore.ts (useAppData/useUndoStack)
View models: store.markerViews/routeViews/portShipments/countryIntel/events/kpis
Events bus: window CustomEvents opsynta:* (open-input, focus-location,
  reset-view, zoom-in/out, pov, pin-screen) — internal, not user-facing.
```

### Routing
There is **no URL router**. Navigation is local React state in `App.tsx`:
`mode: '3d' | '2d'`, booleans `recordsOpen/ratesOpen/companiesOpen/fertilizerOpen`,
`recordsFilter`, `focusRecordId`, `panelQuery`, `fertHighlight`. Panels are
modals over the globe; deep-linking/sharing a view by URL is not possible.
For ROUTER this must become real routes (needs an approval-gated decision:
add a router lib vs. a tiny hash/state router — recommendation in §7 Pass 2).

### Data layer — no database, no auth
- Persistence is `localStorage` only: key `opsynta-globe-v1` (AppData document:
  `records[]`, `sources[]`, `customLocations[]`), plus seed flag, corrupt-data
  backup key, `opsynta:lang`, and the sound preference key.
- `services/store.ts` (`OpsyntaStore`, singleton `export const store`):
  load/validate/migrate on boot, atomic validated mutations, undo stack (8),
  import/export JSON (5 MB cap), AM-tracker one-time seed, demo seed.
  Public surface intentionally mirrors a future API adapter
  (`allLocations`, `allRecords`, `markerViews`, `routeViews`, …).
- `services/validation.ts` (schema v2; `verification` separate from
  `status` approval) + `services/migrations.ts` (v1→v2).
- Domain contract in `src/types.ts`: 8 `IntelCategory` values, `RecordStatus`
  workflow (pending/approved/needs_location/needs_info/rejected/archived),
  `ConfidenceLevel`, `GazetteerEntry`, `SourceRecord` provenance.
- **No backend DB and no Supabase client in code.** Supabase (Opsynta-Main)
  exists only as project history in docs/memory — محتاجة تأكيد before any
  ROUTER backend decision. Auth: none (single local operator persona "OT").

### Static research datasets (bundled TS modules, not a DB)
| Module | Content |
|---|---|
| `src/data/demo.ts` + `amTracker.ts` | demo seed + AM tracker extract (seeded once) |
| `src/data/companies.ts` | 61 companies, 7 sections, AM-fit scoring |
| `src/data/fertilizer.ts` (+ Importers) | 118 merged fertilizer companies, freight, benchmark |
| `src/data/fertilizerPublicEvidence.ts` | 27 public-evidence baseline companies + 2024 trade baseline |
| `src/data/fertilizerSupplierResearch.ts` | 46 MAP/MKP suppliers (R1+R2 merged) |
| `src/data/mapMkpSupplierDatabase.ts` | 45-company workbook DB + Egypt fit + top-15 + 110 Comtrade rows |
| `src/data/gazetteer.ts` | ports/cities/chokepoints → verified coordinates (never invented) |

These are reference/research datasets. Under ROUTER doctrine they belong in
the *Network/intelligence* layer, not as the public product surface — see §6.

## 3. Globe & map rendering (preserve — do not rebuild)

- `src/components/GlobeView.tsx` (819 lines): globe.gl + three.js, custom
  night-side GLSL shader (`createGlobeMaterial`, contour boost), atmosphere
  `#5AA9E6`, texture sets per device tier (`/textures/earth-night.jpg` +
  topology bump; mobile WebP set) verified before wiring
  (`verifyTextureSet`), `deviceProfile` + `FpsGovernor` adaptive tiers,
  idle auto-rotation (10 s resume), drag/wheel/touch via globe.gl controls.
- Country layer: `services/countryLayer.ts` merges polygons into one mesh per
  country (avoids ~3,000-object scene), hover → `CountryPopup`.
- Markers: `htmlElementsData` DOM markers from `store.markerViews()`
  (kinds: `destination` POD-grouped, `info`, `alert`, plus synthetic
  `callout` pin) with label declutter (~900 ms scan, alert > destination).
- Arcs: `arcsData(store.routeViews())` POL→POD for approved shipments only;
  sea = blue, air = amber; dashed animated. No arc is drawn without
  verified endpoints (store rule).
- Popups: `PortPopup` (portShipments), `CountryPopup` (countryIntel),
  `EventPopup` (events) — anchored via rAF to marker/cursor.
- `src/components/FlatMap.tsx`: equirectangular 2D fallback consuming the
  same store views + same `opsynta:*` view events (zoom/reset/focus).
- Shared camera events let Header search, IconRail reset, ViewControls and
  CommandBar drive either renderer — this seam is ROUTER-ready.

## 4. Intake & extraction pipeline (reusable for ROUTER intake)

`QuickInput` (text/URL/PDF) → `services/extraction/pipeline.ts`
(`classifyText`, `extractCandidates`) + `fields.ts` (regex extractors) +
`geo.ts` (GeoResolver: verified coordinates or `needs_location`, never
guessed) + `llm.ts` (`/api/extract` first, rule fallback) → `ReviewModal`
(human approve/correct/reject; approval ≠ verification) → store.
`services/pdf.ts` (lazy pdf.js), `services/urlFetch.ts` (`/api/fetch-url`).
`commands/commandParser.ts` + `CommandBar`: NL commands (remove/archive/
resolve, open rates/companies/fertilizer) with multi-match picker.
`services/globalSearch.ts` + Header search: unified search over locations,
records, companies, fertilizer, supplier datasets.

## 5. Server routes & deployment configuration

- Single shared API implementation: `.zcode-site/stage/proxy-route.mjs`
  (`handleFetchUrl`, `handleLlmExtract`) used by **both** Vite dev/preview
  (`vite.config.ts` plugin, port 3000, `allowedHosts: true`) **and** the
  production static server — parity by construction.
- Guards (single source, do not duplicate): `ssrf-guard.mjs` (DNS-pinned,
  redirect re-validation, blocked ranges, allowlist) + `api-guard.mjs`
  (64 KB JSON cap, per-IP rate/concurrency limits).
- Env vars (server only, never browser): `OPSYNTA_LLM_API_KEY`
  (fallback `OPENAI_API_KEY`), `OPSYNTA_LLM_BASE_URL`, `OPSYNTA_LLM_MODEL`,
  `OPSYNTA_LLM_TIMEOUT_MS`, `OPSYNTA_FETCH_ALLOWLIST`, `OPSYNTA_FETCH_PORTS`;
  server: `PORT`, `SPA_FALLBACK`.
- Production: `.zcode-site/stage/static-server.mjs` (zero-dep Node http,
  `0.0.0.0:$PORT`, SPA fallback, immutable caching for hashed `/assets/`)
  started by `start.sh` (bash, `cd` stage dir, `SITE_DIR=dist`).
  `.zcode-site.json` holds `siteId` + `domainLabel` — **production resource
  identifiers: do not touch without explicit approval.**
- Build: `tsc -b && vite build`; manual chunks `globe` (globe.gl+three) and
  `pdfjs` kept out of the initial bundle. `dist/` is gitignored output.

## 6. Gaps vs ROUTER.md (honest list)

| ROUTER requirement | Current state |
|---|---|
| Closed network, authenticated orgs/roles | ❌ No auth at all; single "OT" persona; frontend-only visibility would be insecure with real data |
| Backend DB + RBAC + audit trail | ❌ localStorage only; undo stack is not an audit log |
| URL routing / deep links (shipment rooms) | ❌ State-only panels; no router |
| Request → qualification → Match & Assign → invitation → quote → confirm | ❌ Closest analogue: intake→review→approve records; no invitations/quotes/legs |
| Shipment Room (chat/docs/tasks/milestones) | ❌ Records panel + popups only; no threaded room, doc versions, tasks |
| Partner/Customer living cards | ⚠️ Static research profiles exist (companies/fertilizer/suppliers) but are public-dataset style, no event-driven counters |
| Globe semantics | ⚠️ Markers are destination/info/alert; arcs are shipment POL→POD. No partner-coverage vs leg-state distinction, no leg states (planned/invited/confirmed/…) |
| Privacy on globe | ❌ No role-aware filtering (no roles exist) |
| Branding | ❌ OPSYNTA wordmark/title/PREMIUM pill in UI (Pass 1 fixes shell) |
| Demo honesty | ✅ Demo labelled, NPV/gaps preserved, no invented coordinates — keep this discipline |

## 7. Migration plan (incremental, globe preserved)

Approval gates are marked ⛔ — stop there until explicit approval.

- **Pass 1 — Rebrand shell** ✅ (this branch): ROUTER wordmark/title/metadata,
  Overview naming, nav labels to ROUTER IA, remove PREMIUM pill, counters
  relabelled to active-shipments/critical-alerts (still derived from real
  store records — no fabricated numbers). Internal keys (`opsynta-globe-v1`,
  `opsynta:*` events, `opsynta_estimate`) intentionally kept to avoid data loss.
- **Pass 2 — Overview semantics:** extend `MarkerView`/`RouteView` with
  leg state + entity kind (partner coverage / shipment endpoint / leg /
  exception) in `types.ts` + store views; distinct marker shapes/colors +
  legend in both renderers; click → detail drawer. Needs router decision ⛔
  (add router lib vs hash-state router) and role model decision ⛔.
  *Partial (2026-12-25, local branch only):* partner-coverage markers
  (`kind: 'partner'`, diamond/violet, exact gazetteer matches only) and
  leg-state arc colours (planned gray / at-risk amber / completed green)
  in both renderers + legend row; partner hover opens `PartnerPopup`.
- **Pass 3 — Requests & Match & Assign:** new typed entities
  (`ShipmentRequest`, `PartnerInvitation`, `PartnerResponse`, `Quotation`)
  in a service layer above the store shape; reuse QuickInput/extraction for
  intake; manual candidate selection UI; no auto-broadcast by construction.
  *Partial (2026-12-25, local branch only):* `src/router/` prototype store
  (`router-v1`, demo-labelled) + `RouterPanel` Requests/Dispatch tabs —
  qualification, manual selection, invitations only to selected partners,
  response states kept distinct (assessment ≠ execution). No server, no auth.
- **Pass 4 — Partner/Customer cards:** adapt `companies`/partner datasets into
  internal profiles with the five separate dimensions (approval, activity,
  availability, volume, performance) + evidence/freshness fields.
- **Pass 5 — Shipment Room:** room shell over a shipment record: parties,
  legs, messages (internal vs party-visible), documents with versions,
  tasks/milestones, activity timeline. Server persistence required ⛔
  (backend choice: reuse Supabase Opsynta-Main vs new — decision gate).
  *Partial (2026-12-25, local branch only):* prototype room in
  `RouterPanel` (legs + status actions, messages with internal/participants
  visibility, document metadata + versions, tasks) over the local
  `router-v1` store. No uploads, chat delivery, or external email is claimed.
- **Pass 6 — Alerts/tasks/fees:** task/notification model from real dates
  only; separate customer/partner fee records; no escrow, no payments.
- **Pass 7 — Validation:** typecheck, test suites, production build,
  stale-brand sweep, responsive + 2D fallback checks.

Non-goals (from ROUTER.md §16/19.2): carrier integrations, public directory,
auto-assignment, GPS tracking without a source, escrow, paid ranking.

## 8. What was preserved in Pass 1

GlobeView/FlatMap renderers, textures, country layer, store + validation +
migrations, extraction pipeline, SSRF/API guards, deployment config, all
research datasets, tests (~188 data + 19 URL-security). `main`, the remote,
and the deployed site were not touched; work lives on local branch
`router-transformation` for review.
