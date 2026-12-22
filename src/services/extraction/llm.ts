/**
 * Smart extraction — LLM first, rule-based fallback (Sections 7D, 8, 10).
 *
 * The browser asks the local /api/extract route (vite.config.ts /
 * static-server.mjs) to run an OpenAI-compatible chat model over the source.
 * The model returns JSON shaped like the Opsynta `IntelligenceRecord` contract.
 * Everything it returns is untrusted input: `hydrateRecord` validates every
 * field, whitelists enums, normalises dates and resolves geography ONLY through
 * the verified gazetteer — the model never supplies coordinates.
 *
 * If no model is configured, the call fails, times out or returns garbage, we
 * fall back to the deterministic rule-based pipeline (`extractCandidates`).
 * Either way the human Review step (approve / edit / reject) is mandatory.
 */

import type {
  AgentPayload,
  ConfidenceLevel,
  CountryIntelPayload,
  EventPayload,
  EventStatus,
  GazetteerEntry,
  GeoBinding,
  IntelligenceRecord,
  IntelCategory,
  PortPayload,
  RatesPayload,
  ShipmentPayload,
  SourceRecord,
  TransportMode,
} from '../../types';
import { CATEGORY_LABEL, RATE_PROVIDER_TYPES } from '../../types';
import { findGazetteer } from '../../data/gazetteer';
import { createSourceRecord, extractCandidates, uid, type SourceMeta } from './pipeline';

export type ExtractionEngine = 'llm' | 'rules';

export interface SmartExtractionOutcome {
  source: SourceRecord;
  candidates: IntelligenceRecord[];
  engine: ExtractionEngine;
  model?: string;
  /** Why the rule-based fallback was used (shown nowhere unless needed). */
  notice?: string;
}

const CATEGORIES = Object.keys(CATEGORY_LABEL) as IntelCategory[];
const CONFIDENCES: ConfidenceLevel[] = ['explicit', 'source-reported', 'inferred', 'low'];
const MODES: TransportMode[] = ['sea', 'air', 'land', 'unknown'];
const EVENT_STATUSES: EventStatus[] = ['monitoring', 'active', 'resolved'];
type GeoRole = 'pol' | 'pod' | 'event' | 'port' | 'country' | 'none';
const GEO_ROLES: GeoRole[] = ['pol', 'pod', 'event', 'port', 'country', 'none'];
const MAX_LLM_RECORDS = 25;
const MAX_SOURCE_CHARS = 12000;

/* ----------------------------- field validators --------------------------- */

function asString(v: unknown, max = 400): string | undefined {
  if (typeof v !== 'string') return undefined;
  const s = v.replace(/\s+/g, ' ').trim();
  return s ? s.slice(0, max) : undefined;
}

function asNumber(v: unknown): number | undefined {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
}

function asEnum<T extends string>(v: unknown, allowed: readonly T[]): T | undefined {
  return typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : undefined;
}

function asStringArray(v: unknown, max = 10, itemMax = 120): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => asString(x, itemMax))
    .filter((x): x is string => Boolean(x))
    .slice(0, max);
}

function asDate(v: unknown): string | undefined {
  const s = asString(v, 24);
  if (!s) return undefined;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : undefined;
}

/** Drop undefined / empty values so payloads only contain stated facts. */
function clean<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    if (typeof v === 'string' && v.trim() === '') continue;
    out[k] = v;
  }
  return out as T;
}

/* ------------------------------ geo resolution ----------------------------- */

function resolveName(name?: string): { entry?: GazetteerEntry; candidates: GazetteerEntry[] } {
  if (!name) return { candidates: [] };
  const hits = findGazetteer(name);
  if (hits.length === 1) return { entry: hits[0], candidates: hits };
  return { candidates: hits.slice(0, 6) };
}

function bindingOf(entry: GazetteerEntry): GeoBinding {
  return {
    location_id: entry.id,
    country_code: entry.country,
    latitude: entry.latitude,
    longitude: entry.longitude,
  };
}

function dedupeEntries(entries: GazetteerEntry[]): GazetteerEntry[] {
  const seen = new Set<string>();
  return entries.filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true)));
}

interface GeoContext {
  countryCode?: string;
  locationName?: string;
  alternateNames: string[];
  role: GeoRole;
  polName?: string;
  podName?: string;
  polEntry?: GazetteerEntry;
  podEntry?: GazetteerEntry;
}

/** Resolve the model's place-name hints through the verified gazetteer only. */
function resolveGeoBinding(category: IntelCategory, ctx: GeoContext): GeoBinding {
  const placeNames = [ctx.locationName, ...ctx.alternateNames].filter((x): x is string => Boolean(x));

  const locate = (): GeoBinding | undefined => {
    for (const name of placeNames) {
      const r = resolveName(name);
      if (r.entry) return bindingOf(r.entry);
    }
    for (const name of placeNames) {
      const r = resolveName(name);
      if (r.candidates.length > 0) {
        return {
          ambiguous: true,
          candidates: dedupeEntries(r.candidates),
          note: `"${name}" could refer to several known places. Pick the intended one.`,
        };
      }
    }
    return undefined;
  };

  switch (category) {
    case 'shipment': {
      if (ctx.podEntry) return bindingOf(ctx.podEntry);
      if (ctx.podName) {
        const r = resolveName(ctx.podName);
        if (r.entry) return bindingOf(r.entry);
        return {
          ambiguous: true,
          candidates: r.candidates.length ? r.candidates : ctx.polEntry ? [ctx.polEntry] : [],
          note: `Destination "${ctx.podName}" needs location review.`,
        };
      }
      if (ctx.polEntry) return bindingOf(ctx.polEntry);
      return (
        locate() ?? {
          ambiguous: true,
          candidates: [],
          note: 'No verified location found for this shipment. Pick the destination.',
        }
      );
    }

    case 'maritime_event': {
      // Events are never pinned to a country just because it is mentioned.
      return (
        locate() ?? {
          ambiguous: true,
          candidates: [],
          note: 'No concrete place identified. Events are not placed on a country just because it is mentioned.',
        }
      );
    }

    case 'port_info':
    case 'general_note': {
      return (
        locate() ?? {
          ambiguous: true,
          candidates: [],
          note: 'This record is not linked to a verified location.',
        }
      );
    }

    default: {
      // country_intel, rates_transit, carrier_insight, agent_network
      const place = locate();
      if (place?.location_id) return place; // concrete port/city marker is more useful than a country
      if (ctx.countryCode) return { country_code: ctx.countryCode };
      if (place) return place;
      return { ambiguous: true, candidates: [], note: 'No verified location or country identified.' };
    }
  }
}

/* ------------------------------ payload mapping ---------------------------- */

interface NormalizedPayload {
  payload: IntelligenceRecord['payload'];
  polName?: string;
  podName?: string;
  polEntry?: GazetteerEntry;
  podEntry?: GazetteerEntry;
}

function normalizePayload(category: IntelCategory, rawPayload: unknown, missing: string[]): NormalizedPayload {
  const p = (rawPayload && typeof rawPayload === 'object' ? rawPayload : {}) as Record<string, unknown>;

  switch (category) {
    case 'shipment': {
      const polName = asString(p.pol, 80);
      const podName = asString(p.pod, 80);
      const polEntry = polName ? resolveName(polName).entry : undefined;
      const podEntry = podName ? resolveName(podName).entry : undefined;
      if (!polName && !missing.some((m) => /\bPOL\b/i.test(m))) missing.push('POL');
      if (!podName && !missing.some((m) => /\bPOD\b/i.test(m))) missing.push('POD');
      const payload: ShipmentPayload = clean({
        commodity: asString(p.commodity, 120),
        mode: asEnum(p.mode, MODES),
        // Gazetteer ids keep routes + popups working; unresolved names stay as text for the reviewer.
        pol: polEntry?.id ?? polName,
        pod: podEntry?.id ?? podName,
        shipping_line: asString(p.shipping_line, 80),
        equipment_type: asString(p.equipment_type, 60),
        quantity: asNumber(p.quantity),
        weight: asString(p.weight, 60),
        incoterm: asString(p.incoterm, 40),
        status: asString(p.status, 60),
        etd: asDate(p.etd),
        eta: asDate(p.eta),
      });
      return { payload, polName, podName, polEntry, podEntry };
    }

    case 'country_intel': {
      const payload: CountryIntelPayload = clean({
        preferred_carriers: asStringArray(p.preferred_carriers, 10, 80),
        freight_insights: asString(p.freight_insights, 300),
        transit_time_insights: asString(p.transit_time_insights, 300),
        logistics_notes: asString(p.logistics_notes, 500),
        registered_agents: asNumber(p.registered_agents),
      });
      return { payload };
    }

    case 'maritime_event': {
      const payload: EventPayload = clean({
        event_type: asString(p.event_type, 80),
        description: asString(p.description, 600),
        affected_area: asString(p.affected_area, 100),
        event_date: asDate(p.event_date),
        event_status: asEnum(p.event_status, EVENT_STATUSES),
        expiry_date: asDate(p.expiry_date),
      });
      return { payload };
    }

    case 'rates_transit':
    case 'carrier_insight': {
      const payload: RatesPayload = clean({
        carrier: asString(p.carrier, 80),
        provider_type: asEnum(p.provider_type, RATE_PROVIDER_TYPES),
        rate: asString(p.rate, 120),
        transit_time: asString(p.transit_time, 120),
        route: asString(p.route, 160),
        scope_note: asString(p.scope_note, 300),
      });
      return { payload };
    }

    case 'agent_network': {
      const payload: AgentPayload = clean({
        company: asString(p.company, 120),
        contact: asString(p.contact, 200),
        location: asString(p.location, 120),
      });
      return { payload };
    }

    case 'port_info': {
      const payload: PortPayload = clean({
        note: asString(p.note, 500),
        restrictions: asString(p.restrictions, 300),
      });
      return { payload };
    }

    default: {
      const payload = clean({ note: asString(p.note, 600) });
      return { payload };
    }
  }
}

/* ------------------------------ record hydration --------------------------- */

function hydrateRecord(raw: unknown, source: SourceRecord, created: string, rawText: string): IntelligenceRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, any>;

  const category: IntelCategory = CATEGORIES.includes(r.category) ? r.category : 'general_note';
  const missing = asStringArray(r.missing_fields, 12, 80);
  const countryRaw = asString(r.country_code, 8)?.toUpperCase();
  const countryCode = countryRaw && /^[A-Z]{2}$/.test(countryRaw) ? countryRaw : undefined;

  const { payload, polName, podName, polEntry, podEntry } = normalizePayload(category, r.payload, missing);

  const hint = (r.geo && typeof r.geo === 'object' ? r.geo : {}) as Record<string, unknown>;
  const geo = resolveGeoBinding(category, {
    countryCode,
    locationName: asString(hint.location_name, 120),
    alternateNames: asStringArray(hint.alternate_names, 8, 120),
    role: asEnum(hint.role, GEO_ROLES) ?? 'none',
    polName,
    podName,
    polEntry,
    podEntry,
  });

  const finalCountry = countryCode ?? geo.country_code ?? polEntry?.country ?? podEntry?.country;
  const locationLabel = geo.location_id
    ? findGazetteer(geo.location_id)[0]?.name
    : undefined;
  const subject =
    asString(r.subject, 120) ??
    `${locationLabel ?? finalCountry ?? 'General'} — ${CATEGORY_LABEL[category]}`;

  const confidence =
    asEnum(r.confidence, CONFIDENCES) ?? (category === 'general_note' ? 'low' : 'source-reported');
  const note =
    asString(r.extraction_note, 600) ??
    `Extraction note (AI): ${rawText.replace(/\s+/g, ' ').trim().slice(0, 180)}`;

  return {
    record_id: uid('rec'),
    category,
    subject,
    country_code: finalCountry,
    related_location: asString(r.related_location, 120),
    related_company: asString(r.related_company, 120),
    payload,
    geo,
    source_id: source.source_id,
    publication_date: asDate(r.publication_date) ?? source.publication_date,
    created_at: created,
    status: geo.ambiguous ? 'needs_location' : 'pending',
    confidence,
    extraction_note: note,
    missing_fields: missing,
  };
}

/** Validate + hydrate the raw records returned by /api/extract into IntelligenceRecord[]. */
export function hydrateLlmRecords(rawRecords: unknown[], source: SourceRecord, rawText: string): IntelligenceRecord[] {
  const created = new Date().toISOString();
  const out: IntelligenceRecord[] = [];
  const seen = new Set<string>();
  for (const raw of rawRecords.slice(0, MAX_LLM_RECORDS)) {
    const record = hydrateRecord(raw, source, created, rawText);
    if (!record) continue;
    const key = `${record.category}|${record.geo?.location_id ?? ''}|${record.country_code ?? ''}|${record.subject.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(record);
  }
  return out;
}

/* ------------------------------ public entry ------------------------------- */

/**
 * Extract candidates with the LLM when the server is configured for it, and
 * fall back to the deterministic rule-based pipeline otherwise (or on any
 * error). The returned source + candidates feed the existing ReviewModal.
 */
export async function extractCandidatesSmart(rawText: string, sourceMeta: SourceMeta): Promise<SmartExtractionOutcome> {
  const text = String(rawText ?? '').trim();
  const source = createSourceRecord(text, sourceMeta);

  const fallback = (notice?: string): SmartExtractionOutcome => {
    const rules = extractCandidates(rawText, sourceMeta, source);
    return { source: rules.source, candidates: rules.candidates, engine: 'rules', notice };
  };

  if (typeof fetch !== 'function' || text.length < 10) return fallback();

  try {
    const res = await fetch('/api/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: text.slice(0, MAX_SOURCE_CHARS),
        source_type: sourceMeta.source_type,
        title: sourceMeta.title,
        url: sourceMeta.url,
      }),
    });
    if (!res.ok) return fallback(`Extraction route returned HTTP ${res.status}.`);

    const data = (await res.json()) as { ok?: boolean; records?: unknown; model?: string; message?: string };
    if (data?.ok && Array.isArray(data.records)) {
      const candidates = hydrateLlmRecords(data.records, source, text);
      if (candidates.length > 0) {
        return {
          source,
          candidates,
          engine: 'llm',
          model: typeof data.model === 'string' ? data.model : undefined,
        };
      }
      return fallback('The model returned no usable records.');
    }
    return fallback(typeof data?.message === 'string' ? data.message : undefined);
  } catch {
    return fallback('The extraction route is not reachable.');
  }
}
