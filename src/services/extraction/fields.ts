/**
 * Field extractors — regex-based detection of logistics facts (Section 8).
 *
 * The extraction layer is deliberately modular and conservative: it only claims
 * a field when the text clearly states it. Everything it cannot establish stays
 * in `missing_fields` for the human review stage. A future AI service can be
 * swapped in behind the same interface without touching the review UI.
 */

import { GAZETTEER, findGazetteer, normalizePlaceName } from '../../data/gazetteer';
import type { GazetteerEntry } from '../../types';

/* ------------------------------- dates ------------------------------------ */

export type DateStyle = 'iso' | 'eu' | 'us' | 'long';

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9,
  september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** True only for a real calendar date (rejects e.g. 2026-13-40). */
function isRealIsoDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return dt.getUTCFullYear() === Number(m[1]) && dt.getUTCMonth() === Number(m[2]) - 1 && dt.getUTCDate() === Number(m[3]);
}

export function normalizeDate(raw: string): string | undefined {
  const s = raw.trim();
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
  if (m) {
    // treat as day-first (European) unless day > 12 forces month-first reading
    let d = +m[1], mo = +m[2];
    if (d > 12 && mo <= 12) return `${m[3]}-${pad(mo)}-${pad(d)}`;
    if (mo > 12 && d <= 12) return `${m[3]}-${pad(d)}-${pad(mo)}`;
    return `${m[3]}-${pad(mo)}-${pad(d)}`;
  }
  m = /^([a-zA-Z]{3,9})\.?\s+(\d{1,2}),?\s*(\d{4})$/.exec(s);
  if (m && MONTHS[m[1].toLowerCase()]) return `${m[3]}-${pad(MONTHS[m[1].toLowerCase()])}-${pad(+m[2])}`;
  m = /^(\d{1,2})\s+([a-zA-Z]{3,9})\.?\s+(\d{4})$/.exec(s);
  if (m && MONTHS[m[2].toLowerCase()]) return `${m[3]}-${pad(MONTHS[m[2].toLowerCase()])}-${pad(+m[1])}`;
  return undefined;
}

/** All dates found in text with their surrounding label (ETA / ETD / none). */
export function extractDates(text: string): { eta?: string; etd?: string; event?: string; published?: string; anyDates: string[] } {
  const anyDates: string[] = [];
  let eta: string | undefined;
  let etd: string | undefined;
  let event: string | undefined;
  let published: string | undefined;

  const dateRe = /(\d{4}[-/.]\d{1,2}[-/.]\d{1,2})|(\d{1,2}[-/.]\d{1,2}[-/.]\d{4})|([a-zA-Z]{3,9}\.?\s+\d{1,2},?\s*\d{4})|(\d{1,2}\s+[a-zA-Z]{3,9}\.?\s+\d{4})/g;

  const labelAt = (idx: number): string => {
    const before = text.slice(Math.max(0, idx - 60), idx).toLowerCase();
    if (/\beta\b|\bexpected arrival\b|\barrival\b/.test(before)) return 'eta';
    if (/\betd\b|\bdeparture\b|\bsailed\b/.test(before)) return 'etd';
    if (/\bpublish|\bposted|\bupdated\b|\breported on\b|\barticle\b/.test(before)) return 'published';
    return 'none';
  };

  let match: RegExpExecArray | null;
  const seen = new Set<string>();
  while ((match = dateRe.exec(text))) {
    const norm = normalizeDate(match[0]);
    if (!norm || seen.has(norm) || !isRealIsoDate(norm)) continue;
    seen.add(norm);
    anyDates.push(norm);
    const label = labelAt(match.index);
    if (label === 'eta' && !eta) eta = norm;
    else if (label === 'etd' && !etd) etd = norm;
    else if (label === 'published' && !published) published = norm;
    else if (!event) event = norm;
  }
  return { eta, etd, event, published, anyDates };
}

/* ------------------------------- money ------------------------------------- */

export function extractRates(text: string): string[] {
  const out: string[] = [];
  const re =
    /((?:USD|EUR|GBP|CNY|EGP|AED)\s?[\d,.]+|(?:[$€£¥]|(?:EGP|AED)\s?)\s?[\d,.]+(?:\s?(?:per|\/)\s?(?:40|20)\s?(?:'|ft|feet|ft\.)?(?:HC|GP|HQ|reefer|RF)?|\/?container)?)\s?(?:[\d,.]+\s?(?:USD|EUR|per container))?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const v = m[0].trim();
    if (v.length > 2 && !out.includes(v)) out.push(v);
  }
  return out;
}

/* ------------------------------ equipment ---------------------------------- */

export type Equipment = { quantity?: number; type: string };

export function extractEquipment(text: string): Equipment[] {
  const out: Equipment[] = [];
  const re =
    /(\d+)\s*[x×]\s*(?:container\s*)?(\d{2})\s?(?:'|ft|feet|ft\.)?\s*(HC|GP|HQ|STD|reefer|RF|FL|OT|FR|high[- ]?cube|dry)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const qty = +m[1];
    const size = m[2];
    let kind = (m[3] || '').toUpperCase();
    if (!kind) kind = 'DRY';
    if (kind === 'HIGHCUBE' || kind === 'HIGH-CUBE' || kind === 'HIGH CUBE') kind = 'HC';
    const type = `${size}' ${kind}`.trim();
    if (!out.some((e) => e.type === type)) out.push({ quantity: qty, type });
  }
  return out;
}

export function extractWeight(text: string): string | undefined {
  const m = /([\d.,]+)\s?(kgs?|kilograms?|kg|tons?|tonnes?|mt|lbs?)\b/i.exec(text);
  return m ? m[0] : undefined;
}

/* ------------------------------- carriers ---------------------------------- */

export function extractCarriers(text: string): string[] {
  const found: string[] = [];
  const t = text.replace(/hapag[- ]?lloyd/gi, 'hapag-lloyd');
  for (const c of [
    'Maersk', 'MSC', 'CMA CGM', 'CMACGM', 'COSCO', 'Hapag-Lloyd', 'Hapag Lloyd', 'Evergreen',
    'ONE', 'HMM', 'Yang Ming', 'ZIM', 'PIL', 'Wan Hai', 'KMTC', 'IRISL', 'OOCL', 'APL',
    'Sealand', 'Hamburg Sud', 'Arkas',
    'Emirates SkyCargo', 'Qatar Airways Cargo', 'Turkish Cargo', 'Lufthansa Cargo', 'EVA Air Cargo',
    'Cathay Cargo', 'Korean Air Cargo', 'Cargolux', 'Ethiopian Cargo', 'EgyptAir Cargo',
  ]) {
    const re = new RegExp(`\\b${c.replace(/[- ]/g, '[- ]?')}\\b`, 'i');
    if (re.test(t)) found.push(c === 'Hapag Lloyd' || c === 'Hapag-Lloyd' ? 'Hapag-Lloyd' : c === 'CMACGM' ? 'CMA CGM' : c);
  }
  return [...new Set(found)];
}

/* --------------------------------- mode ------------------------------------ */

export function detectMode(text: string): 'sea' | 'air' | 'land' | 'unknown' {
  const t = text.toLowerCase();
  const air = /\b(air(?:craft|freight| cargo)?|awb|airline|flight|skycargo|air waybill)\b/.test(t);
  const sea = /\b(sea|ocean|vessel|ship|shipping line|b\/l|bill of lading|reefer|container vessel|containers?|etd port|port of loading|20'|40'|40hc)\b/.test(t);
  const land = /\b(truck|road|rail|land transport)\b/.test(t);
  if (air && !sea) return 'air';
  if (sea && !air) return 'sea';
  if (land && !sea && !air) return 'land';
  if (sea && air) {
    // both words present — prefer sea when vessel/BL terms dominate
    return /\b(vessel|bill of lading|reefer|sailed)\b/.test(t) ? 'sea' : 'air';
  }
  return 'unknown';
}

/* ------------------------------- status ------------------------------------ */

const STATUS_KEYWORDS: [RegExp, string][] = [
  [/\bin transit\b/i, 'In Transit'],
  [/\bdepart(ed|ure (?:done|completed))\b/i, 'Departed'],
  [/\barrived?\b/i, 'Arrived'],
  [/\bdischarged\b/i, 'Discharged'],
  [/\bcustoms clearance\b/i, 'Customs Clearance'],
  [/\bdelivered\b/i, 'Delivered'],
  [/\bbook(ed|ing)\b/i, 'Booked'],
  [/\brolled\b/i, 'Rolled'],
  [/\bcancel(l)?ed\b/i, 'Cancelled'],
  [/\bata\b|\bactual time of arrival\b/i, 'Arrived'],
];

export function extractStatus(text: string): string | undefined {
  for (const [re, label] of STATUS_KEYWORDS) {
    if (re.test(text)) return label;
  }
  return undefined;
}

/* ------------------------------ incoterm ----------------------------------- */

const INCOTERMS = ['EXW', 'FCA', 'FAS', 'FOB', 'CFR', 'CIF', 'CPT', 'CIP', 'DAP', 'DPU', 'DDP'];

export function extractIncoterm(text: string): string | undefined {
  const m = new RegExp(`\\b(${INCOTERMS.join('|')})\\b(?:\\s*\\(([^)]{1,40})\\))?`, 'i').exec(text);
  if (!m) return undefined;
  const base = m[1].toUpperCase();
  return m[2] ? `${base} (${m[2].trim()})` : base;
}

/* ---------------------------- commodity ------------------------------------ */

export function extractCommodity(text: string): string | undefined {
  const labeled = /\bcommodity\s*[:\-]\s*([^\n;]{3,60})/i.exec(text);
  if (labeled) return labeled[1].trim();
  const goods = /\b(goods|cargo|commodity)\s*[:\-]\s*([^\n;]{3,60})/i.exec(text);
  if (goods) return goods[2].trim();
  const quoted = /"([^"\n]{3,60})"/.exec(text);
  if (quoted && /\b(onions|potatoes|electronics|garlic|rice|wheat|corn|fruit|citrus|apples|pears|strawberries|flowers|textiles|machinery|chemicals|fertilizer|paper|steel|timber|sugar|peanuts|beans|sunflower|oil|seed|cotton|apparel|spare parts|auto parts|pharma)\b/i.test(quoted[1])) {
    return quoted[1].trim();
  }
  const known = /\b(fresh (?:onions?|potatoes|garlic|carrots|tomatoes|strawberries|cut flowers)|onions? (?:and|&) potatoes|consumer electronics|textiles machinery|general cargo|dangerous goods|perishables?|pharmaceuticals?|refrigerated cargo)\b/i.exec(
    text
  );
  if (known) return known[0].replace(/\s+/g, ' ').trim();
  return undefined;
}

/* ---------------------------- locations ------------------------------------ */

export interface LocationMention {
  entry: GazetteerEntry;
  matchedText: string;
  role?: 'pol' | 'pod';
  exact: boolean;
}

/** Find all gazetteer places mentioned anywhere in the text. */
export function findLocationMentions(text: string): LocationMention[] {
  const mentions: LocationMention[] = [];
  const seen = new Set<string>();

  const tryAdd = (query: string, exact: boolean, role?: 'pol' | 'pod') => {
    const hits = findGazetteer(query);
    if (hits.length === 0) return;
    // exact name match only takes the first; partial matches flagged ambiguous upstream
    const hit = hits[0];
    if (!seen.has(hit.id)) {
      seen.add(hit.id);
      mentions.push({ entry: hit, matchedText: query, role, exact });
    } else if (role) {
      const existing = mentions.find((m) => m.entry.id === hit.id);
      if (existing) existing.role = role;
    }
  };

  /* 1) labeled roles: POL: / POD: / Port of Loading / Port of Discharge / from X to Y */
  const polLabeled = /(?:pol|port of loading|origin)\s*[:\-]?\s*([A-Za-z'’ \-()]{3,40})/gi;
  const podLabeled = /(?:pod|port of discharge|destination|final destination)\s*[:\-]?\s*([A-Za-z'’ \-()]{3,40})/gi;
  let m: RegExpExecArray | null;
  while ((m = polLabeled.exec(text))) tryAdd(cleanPlace(m[1]), true, 'pol');
  while ((m = podLabeled.exec(text))) tryAdd(cleanPlace(m[1]), true, 'pod');

  /* 2) "from X to Y" patterns (all of them, each assigned POL/POD) */
  const routeRe = /\bfrom\s+([A-Za-z'’ \-()]{3,40}?)\s+(?:to|→|->)\s+([A-Za-z'’ \-()]{3,40})/gi;
  let rm: RegExpExecArray | null;
  while ((rm = routeRe.exec(text))) {
    tryAdd(cleanPlace(rm[1]), false, 'pol');
    tryAdd(cleanPlace(rm[2]), false, 'pod');
  }
  if (mentions.some((x) => x.role)) {
    // already have roles; also scan remaining gazetteer names for context
    for (const g of GAZETTEER) {
      if (seen.has(g.id)) continue;
      if (mentions.filter((x) => x.role).length >= 2) break;
      if (textWordBounded(text, g.name)) tryAdd(g.name, true);
    }
    return mentions;
  }

  /* 3) scan all gazetteer names against the text */
  const all: LocationMention[] = [];
  for (const g of GAZETTEER) {
    const matched = textWordBounded(text, g.name);
    const aliasMatched = (g.aliases || []).find((a) => textWordBounded(text, a));
    if (matched || aliasMatched) {
      if (!seen.has(g.id)) {
        seen.add(g.id);
        all.push({ entry: g, matchedText: matched ? g.name : aliasMatched!, exact: true });
      }
    }
  }
  mentions.push(...all);
  return mentions;
}

function cleanPlace(raw: string): string {
  return raw
    .replace(/\b(port|harbour|harbor|airport|intl|international|city)\b/gi, ' ')
    .replace(/[.,;:]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function textWordBounded(text: string, name: string): boolean {
  const n = normalizePlaceName(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(^|[^a-z0-9])${n}([^a-z0-9]|$)`, 'i');
  return re.test(normalizePlaceName(text));
}

/* --------------------------- event signals --------------------------------- */

const EVENT_SIGNALS: RegExp[] = [
  /\b(disruption|disrupted)\b/i,
  /\b(closed?|closure)\b.*\b(port|strait|canal|channel|waterway|terminal|berth)\b/i,
  /\b(port|strait|canal|channel|waterway|terminal|berth)\b.*\b(closed?|closure|suspend(ed|s)?)\b/i,
  /\b(attack(ed)?|strike(s|d)?|hijack|military action|war risk)\b/i,
  /\b(congestion|congested|overcrowd)\b/i,
  /\b(divert(ed|sion)|rerouted?|re[- ]routed?)\b/i,
  /\b(blocked?|blockade)\b/i,
  /\b(operational restrictions?|draft restrictions?|weather warnings?|typhoon|storm|fog|swell)\b/i,
  /\b(delay(s|ed)?)\b.*\b(shipping|vessels?|navigation|transit)\b/i,
];

export function hasEventSignals(text: string): boolean {
  return EVENT_SIGNALS.some((re) => re.test(text));
}

export function extractEventType(text: string): string {
  const t = text.toLowerCase();
  if (/\battack|hijack|military\b/.test(t)) return 'Security incident';
  if (/\bstrike|labour|labor\b/.test(t)) return 'Labour action';
  if (/\btyphoon|storm|fog|weather|swell\b/.test(t)) return 'Severe weather';
  if (/\bclosure|closed|suspend\b/.test(t)) return 'Port / route closure';
  if (/\bcongestion\b/.test(t)) return 'Port congestion';
  if (/\bdivert|rerout\b/.test(t)) return 'Route diversion';
  if (/\bdraft restriction\b/.test(t)) return 'Draft restriction';
  if (/\bdisruption\b/.test(t)) return 'Navigation disruption';
  return 'Maritime development';
}

/* ---------------------------- contacts -------------------------------------- */

export function extractContacts(text: string): { emails: string[]; phones: string[] } {
  const emails = [...text.matchAll(/[\w.+-]+@[\w-]+\.[\w.]{2,}/g)].map((x) => x[0]);
  const phones = [...text.matchAll(/(\+\d{1,3}[\s-]?)?(\d[\s-]?){8,12}\d/g)].map((x) => x[0].trim()).filter((p) => p.replace(/\D/g, '').length >= 9);
  return { emails: [...new Set(emails)], phones: [...new Set(phones)].slice(0, 3) };
}
