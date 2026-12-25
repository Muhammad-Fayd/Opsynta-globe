# ROUTER — The Neutral Operating Network for Freight

> Formerly OPSYNTA Global Globe. The transformation is incremental and in
> progress on branch `router-transformation`; see
> [`docs/AUDIT_ROUTER_MIGRATION_PLAN.md`](./docs/AUDIT_ROUTER_MIGRATION_PLAN.md).

A standalone 3D Earth globe visualising shipments and destinations, shipping
routes, country-level intelligence and maritime events — with a Quick
Intelligence Input workflow for feeding it information. ROUTER operations
context: a closed freight intelligence network where ROUTER manages the
process, parties retain their responsibilities, and every authorized action
leaves a record.

The UI follows the approved **Logistics Dashboard Design System — Theme B (Departments)**.
The palette, typography, layout rules and the pinned globe look are documented in
[`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md).

## Stack

- **React 18 + TypeScript + Vite** — frontend
- **globe.gl (three.js)** — interactive 3D Earth (drag / wheel / touch, idle auto-rotation)
  plus a lightweight 2D flat-map fallback (`FlatMap.tsx`)
- **pdf.js** — in-browser PDF text extraction, **lazily loaded** on first PDF selection
  (~400 KB kept out of the initial bundle)
- **Google Sans** (self-hosted Regular 400 in `public/fonts/GoogleSans.ttf`, covering Latin + Arabic; heavier weights are browser-synthesised)
- **Web Audio API** — synthesised interaction sounds (no audio assets)
- **localStorage** — persistence for approved records (survives page refresh)
- No database, no authentication, no external backend. The only server-side routes are a
  small local API (dev/preview middleware in `vite.config.ts`, production twin in
  `.zcode-site/stage/static-server.mjs`):
  - `POST /api/fetch-url` — SSRF-guarded URL proxy for pasted links
  - `POST /api/extract` — optional LLM extraction (falls back to the built-in rule engine)

## Run

```bash
npm install
npm run dev        # → http://localhost:3000
```

Production build:

```bash
npm run build      # tsc -b && vite build
npm run preview    # serves the built app on port 3000
```

## Server environment variables

All optional; the app runs fully without them.

| Variable | Default | Purpose |
|---|---|---|
| `OPSYNTA_LLM_API_KEY` (fallback `OPENAI_API_KEY`) | — | Enables LLM extraction in `/api/extract`. When unset the endpoint answers `{ ok:false, status:"not-configured" }` and the client silently uses the rule-based extractor. The key stays on the server and never reaches the browser. |
| `OPSYNTA_LLM_BASE_URL` | `https://api.openai.com/v1` | Any OpenAI-compatible chat-completions base URL. |
| `OPSYNTA_LLM_MODEL` | `gpt-4o-mini` | Model name sent to the provider. |
| `OPSYNTA_LLM_TIMEOUT_MS` | `45000` | Upstream request timeout. |
| `OPSYNTA_FETCH_ALLOWLIST` | — | Optional comma-separated hostname allowlist for `/api/fetch-url` (e.g. `reuters.com,lloydslist.com`). It can only narrow access — private/reserved IPs stay blocked regardless. |

## Security

### SSRF guard for `/api/fetch-url`

Implemented once in `.zcode-site/stage/ssrf-guard.mjs` and shared by both servers:

- Only `http` / `https`; URLs with embedded credentials are rejected.
- `localhost`, `.local`, `.internal`, single-label hosts and other local names are blocked
  by name; optional allowlist narrows further.
- Every hostname is resolved with DNS and **all** returned addresses must be public.
  Blocked ranges: IPv4 `0/8`, `10/8`, `100.64/10`, `127/8`, `169.254/16`,
  `172.16/12`, `192.0.0/24`, `192.0.2/24`, `192.88.99/24`, `192.168/16`, `198.18/15`,
  `198.51.100/24`, `203.0.113/24`, `224/4`, `240/4`; IPv6 `::`, `::1`, `fc00::/7`,
  `fe80::/10`, `fec0::/10`, `ff00::/8`, `100::/64`, documentation/ORCHID/Teredo ranges,
  and the embedded IPv4 of IPv4-mapped (`::ffff:0:0/96`), IPv4-compatible, NAT64
  (`64:ff9b::/96`, local-use `64:ff9b:1::/48`) and 6to4 (`2002::/16`) addresses.
- The validated IP is **pinned** for the actual socket (`lookup` override), preventing DNS
  rebinding between check and connect.
- Redirects are followed manually (max 5 hops) and **every hop re-runs the full
  validation** — a public URL redirecting to `127.0.0.1` or `169.254.169.254` is blocked
  before any connection is made.
- Response bodies are capped (3 MB) and compressed transfer is disabled
  (`Accept-Encoding: identity`); total timeout 15 s.
- Blocked requests return HTTP 200 `{ ok:false, status:"blocked", message }` so the UI
  explains why the link was refused. Invalid input/protocol/credentials return 400.

### LLM extraction contract

`POST /api/extract` sends the source text to the configured chat model with a strict JSON
schema (`records[]` shaped like `IntelligenceRecord`: category, subject, country_code,
confidence, extraction_note, missing_fields, publication_date, related_location,
related_company, payload, geo hint). Providers without `json_schema` support are retried
with `json_object`. Response: `{ ok:true, model, records }` or `{ ok:false, status:
"not-configured"|"llm-error"|"bad-request", message }`.

The browser side (`src/services/extraction/llm.ts`, `extractCandidatesSmart`) treats the
model output as **untrusted input**:

- whitelists categories, enums, payload shapes, lengths and `YYYY-MM-DD` dates;
- resolves geography **only** through the verified gazetteer — the model never supplies
  coordinates; unresolved places become `needs_location` / ambiguous candidates;
- drops duplicates and caps record count;
- on any failure (no key, HTTP error, timeout, invalid JSON, no usable records) silently
  falls back to the deterministic rule pipeline in `pipeline.ts`;
- the human **Review** step (approve / edit / reject) is always mandatory; the review
  modal shows which engine produced the candidates (`AI EXTRACTION · model` or
  `RULE-BASED EXTRACTION`).

Temporary rule tweak: `rates_transit` / `carrier_insight` classification is anchored to a
named place/port (**mentions**) rather than requiring a country name alone, and the
record's geo is anchored via `resolveRouteGeo` (POD → POL → first port/hub → city →
chokepoint).

## What is included (Phase 1 scope)

- Interactive 3D globe in the approved Theme B style (canvas `#050507`, `#302D40` rail,
  `#111A2B` stat cards, `#3D5CFE` primary, `#93DC73` success, `#FFB033` warning,
  `#5AA9E6` cyan-blue atmosphere / contour glow, Google Sans typography) — see
  `DESIGN_SYSTEM.md`.
- Destination markers with pulsing animation, labels and active-route arcs (POL → POD);
  air routes distinguished from sea routes.
- Three distinct hover interactions:
  1. **Destination ports** — active arrivals popup (commodity, equipment, POL, carrier,
     status, ETA, evidence level).
  2. **Countries** — logistics intelligence popup (carriers, rates, transit, notes —
     only what approved records supply; graceful empty state).
  3. **Maritime alerts** — event popup (type, affected area, event date vs publication
     date, source, status).
- Quick Intelligence Input: paste text, submit a link (SSRF-guarded proxy; blocked /
  login pages reported clearly), or upload PDFs (pdf.js loaded on demand; scanned PDFs are
  detected and skipped — no OCR). **No forms** — text goes to the LLM extractor when
  configured, otherwise to the rule engine.
- Extraction + classification into: shipment, country intelligence, carrier insight, port
  info, agents/network, freight rates & transit, maritime events, general notes.
- Human review before publishing: source snippet, engine chip, extracted fields, category,
  location candidates (ambiguous geography is flagged **Needs Location Review**), missing
  fields, confidence. APPROVE / EDIT / REJECT per candidate.
- Records panel with edit, archive, resolve, remove (undoable; sources preserved),
  JSON import/export.
- Simple text commands: *"Remove the Hormuz alert"*, *"Mark the Red Sea alert as resolved"*,
  *"Show me all pending records"*, *"Undo"* — with a picker when several records match.
- Sound feedback with ON/OFF toggle; throttled; no autoplay before first interaction.
- Clearly labelled demo dataset (7 approved records, marked `DEMO DATA — illustrative`):
  China country intelligence, Montreal reefer shipment (Port Said → Montreal), Rotterdam,
  Chattogram, Frankfurt air shipment, Singapore port note, and an illustrative Hormuz
  alert. All KPI totals, deltas, donuts and category bars are computed live from the
  records — no hardcoded reference figures.

## Architecture

```
src/
  types.ts                    # data contracts (IntelligenceRecord, SourceRecord, payloads…)
  data/
    gazetteer.ts              # verified ports / chokepoints / air hubs (no invented coordinates)
    demo.ts                   # clearly-labelled demo records
  services/
    store.ts                  # local persistence + derived globe views (data adapter seam)
    urlFetch.ts               # link retrieval via /api/fetch-url
    pdf.ts                    # pdf.js text extraction (dynamic import — lazy chunk)
    extraction/
      fields.ts               # regex field extractors used by the rule pipeline
      geo.ts                  # geographic resolution + ambiguity flagging (+ resolveRouteGeo)
      pipeline.ts             # rule-based classification + record construction
      llm.ts                  # /api/extract client, validation + gazetteer hydration, fallback
  commands/commandParser.ts   # simple text commands
  audio/sound.ts              # WebAudio synthesised sounds
  components/
    GlobeView.tsx             # globe.gl wrapper, shaders, markers, arcs, camera framing
    FlatMap.tsx               # 2D fallback map
    popups/                   # PortPopup, CountryPopup, EventPopup
    hud/                      # Header (Opsynta brand), IconRail, StatColumn, ActivitiesPanel,
                              #   TransitFloat, ViewControls, Legend, CommandBar, KpiStrip
    input/                    # QuickInput panel + ReviewModal (approve/edit/reject)
    records/                  # RecordsPanel (edit/archive/resolve/remove)
vite.config.ts                # dev/preview server + /api/fetch-url + /api/extract
.zcode-site/stage/
  static-server.mjs           # production static server (same API contract as vite.config)
  ssrf-guard.mjs              # shared SSRF-safe fetch (zero dependencies)
  llm-extract.mjs             # shared LLM extraction route (zero dependencies)
  start.sh                    # ZCode Sites start script
DESIGN_SYSTEM.md              # locked Theme B tokens + pinned globe style
```

The globe is fully data-driven: editing the local structured data (via the input workflow,
records panel, or JSON import) changes the globe without touching visual components.

## Data contract (Phase 2 readiness)

`IntelligenceRecord`, `SourceRecord`, gazetteer entries and status labels live in
`src/types.ts`. The store exposes a service-shaped surface (`addRecords`, `updateRecord`,
`markerViews`, `routeViews`, `portShipments`, `countryIntel`, `events`, `exportJSON`,
`importJSON`) intended to be swapped for API calls later. `localStorage` key:
`opsynta-globe-v1`.

## Accuracy rules implemented

- No coordinates are ever invented — placement uses the verified gazetteer only (both
  rule-based and LLM extraction).
- Ambiguous locations produce a candidate picker, not a guess.
- Records are not published without human approval; uncertain geography stays hidden.
- Event date vs publication date are kept distinct; old articles are not treated as
  current events.
- Scope of claims is preserved (a carrier rate for one route is not turned into a
  general market ranking).
- Demo data is explicitly labelled everywhere it appears.
