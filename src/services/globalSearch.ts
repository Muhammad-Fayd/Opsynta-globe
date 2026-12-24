/**
 * Global search across everything Opsynta actually holds:
 * gazetteer/custom locations, live intelligence records, the companies
 * directory, the fertilizer company database, the public-evidence importer
 * baseline, and both MAP/MKP supplier datasets.
 *
 * Read-only and honest: it never invents a result and never claims a
 * capability the underlying datasets do not have. Ranking prefers exact
 * titles, then prefix matches, then substring matches, with locations and
 * live records ahead of static reference datasets.
 */

import { COMPANIES } from '../data/companies';
import { ALL_FERTILIZER_COMPANIES } from '../data/fertilizer';
import { PUBLIC_EVIDENCE_COMPANIES } from '../data/fertilizerPublicEvidence';
import { FERTILIZER_SUPPLIERS } from '../data/fertilizerSupplierResearch';
import { MAP_MKP_COMPANIES } from '../data/mapMkpSupplierDatabase';
import type { IntelligenceRecord } from '../types';
import { store } from './store';

export type SearchKind = 'location' | 'record' | 'company' | 'fertilizer' | 'supplier';
export type SearchTarget = 'globe' | 'records' | 'rates' | 'companies' | 'fertilizer';

export interface SearchHit {
  id: string;
  kind: SearchKind;
  title: string;
  subtitle: string;
  target: SearchTarget;
  /** Pre-filled query in the target panel so the matching entry is visible. */
  filterQuery?: string;
  /** Present for location hits. */
  location?: { lat: number; lng: number; name: string };
  /** Present for record hits. */
  recordId?: string;
  score: number;
}

interface IndexEntry {
  id: string;
  kind: SearchKind;
  title: string;
  subtitle: string;
  haystack: string;
  target: SearchTarget;
  filterQuery?: string;
  location?: { lat: number; lng: number; name: string };
  recordId?: string;
}

/** Ranking weight: locations and live records first, then directories. */
const KIND_WEIGHT: Record<SearchKind, number> = {
  location: 60,
  record: 50,
  company: 35,
  fertilizer: 28,
  supplier: 24,
};

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
/** Same title across datasets is one result (the best-ranked one wins). */
const dedupeKey = (e: IndexEntry) => norm(e.title);

function scoreEntry(e: IndexEntry, q: string): number {
  const title = norm(e.title);
  if (title === q) return 1000 + KIND_WEIGHT[e.kind];
  if (title.startsWith(q)) return 700 + KIND_WEIGHT[e.kind];
  if (title.includes(q)) return 450 + KIND_WEIGHT[e.kind];
  if (norm(e.subtitle).includes(q)) return 220 + KIND_WEIGHT[e.kind];
  if (e.haystack.includes(q)) return 90 + KIND_WEIGHT[e.kind];
  return 0;
}

function payloadText(r: IntelligenceRecord): string {
  return Object.values(r.payload ?? {})
    .map((v) => (typeof v === 'string' ? v : Array.isArray(v) ? v.join(' ') : ''))
    .join(' ');
}

let staticIndex: IndexEntry[] | null = null;

function buildStaticIndex(): IndexEntry[] {
  if (staticIndex) return staticIndex;
  const out: IndexEntry[] = [];

  for (const c of COMPANIES) {
    out.push({
      id: `company:${c.id}`,
      kind: 'company',
      title: c.name,
      subtitle: `Companies directory · ${c.category} · fit ${c.amFit}`,
      haystack: norm([c.name, c.entityType, c.location, c.products, c.contact, c.website, c.evidenceNote].filter(Boolean).join(' ')),
      target: 'companies',
      filterQuery: c.name,
    });
  }

  for (const c of ALL_FERTILIZER_COMPANIES) {
    out.push({
      id: `fert:${c.id}`,
      kind: 'fertilizer',
      title: c.name,
      subtitle: `Fertilizer imports · class ${c.classification} · ${c.location}`,
      haystack: norm([c.name, c.nameAr, c.location, c.category, c.products, c.evidence, c.origin, c.supplier, c.email].filter(Boolean).join(' ')),
      target: 'fertilizer',
      filterQuery: c.name,
    });
  }

  for (const c of PUBLIC_EVIDENCE_COMPANIES) {
    out.push({
      id: `evidence:${c.id}`,
      kind: 'fertilizer',
      title: c.name,
      subtitle: `Public-evidence baseline · class ${c.classification}`,
      haystack: norm([c.name, c.location, c.role, c.evidence].filter(Boolean).join(' ')),
      target: 'fertilizer',
      filterQuery: c.name,
    });
  }

  for (const s of FERTILIZER_SUPPLIERS) {
    out.push({
      id: `supplier:${s.id}`,
      kind: 'supplier',
      title: s.name,
      subtitle: `MAP/MKP supplier research · ${s.country} · ${s.documentedIn.join('+')}`,
      haystack: norm([s.name, ...(s.aliases ?? []), s.country, s.location, s.assessment, ...s.products.map((p) => p.product)].filter(Boolean).join(' ')),
      target: 'fertilizer',
      filterQuery: s.name,
    });
  }

  for (const c of MAP_MKP_COMPANIES) {
    out.push({
      id: `db:${c.id}`,
      kind: 'supplier',
      title: c.name,
      subtitle: `MAP/MKP suppliers database · ${c.country} · class ${c.classification}`,
      haystack: norm([c.name, c.localName, c.country, c.cityRegion, c.productsGrades, c.email, c.contactPerson, c.notes].filter(Boolean).join(' ')),
      target: 'fertilizer',
      filterQuery: c.name,
    });
  }

  staticIndex = out;
  return out;
}

/** Search all live + reference data; returns best hits first (capped). */
export function searchOpsynta(query: string, limit = 12): SearchHit[] {
  const q = norm(query);
  if (q.length < 2) return [];

  const entries: IndexEntry[] = [];

  for (const l of store.allLocations()) {
    entries.push({
      id: `location:${l.id}`,
      kind: 'location',
      title: l.name,
      subtitle: `${l.kind === 'port' ? 'Port' : l.kind === 'chokepoint' ? 'Chokepoint' : l.kind === 'hub' ? 'Hub' : 'City'}${l.code ? ` · ${l.code}` : ''}${l.country ? ` · ${l.country}` : ''}`,
      haystack: norm([l.id, l.code, l.name, ...(l.aliases ?? [])].filter(Boolean).join(' ')),
      target: 'globe',
      location: { lat: l.latitude, lng: l.longitude, name: l.name },
    });
  }

  for (const r of store.allRecords()) {
    const body = payloadText(r);
    entries.push({
      id: `record:${r.record_id}`,
      kind: 'record',
      title: r.subject,
      subtitle: `Intelligence record · ${r.category} · ${r.status}`,
      haystack: norm([r.subject, r.category, body].filter(Boolean).join(' ')),
      target: r.category === 'rates_transit' ? 'rates' : 'records',
      filterQuery: r.subject,
      recordId: r.record_id,
    });
  }

  entries.push(...buildStaticIndex());

  const seen = new Set<string>();
  const hits: SearchHit[] = [];
  for (const e of entries) {
    const score = scoreEntry(e, q);
    if (score <= 0) continue;
    const key = dedupeKey(e);
    if (seen.has(key)) continue;
    seen.add(key);
    hits.push({
      id: e.id,
      kind: e.kind,
      title: e.title,
      subtitle: e.subtitle,
      target: e.target,
      filterQuery: e.filterQuery,
      location: e.location,
      recordId: e.recordId,
      score,
    });
  }

  hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  return hits.slice(0, limit);
}

export const SEARCH_KIND_LABEL: Record<SearchKind, string> = {
  location: 'Location',
  record: 'Record',
  company: 'Company',
  fertilizer: 'Fertilizer',
  supplier: 'Supplier',
};
