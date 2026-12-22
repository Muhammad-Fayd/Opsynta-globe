/**
 * Classification + extraction pipeline (Sections 7D, 8, 10).
 *
 * Turns a submitted source (pasted text / fetched URL / PDF text) into
 * IntelligenceRecord candidates awaiting human review. The pipeline is
 * deliberately conservative: it classifies each fragment, extracts only clearly
 * stated fields, preserves the scope of claims, distinguishes event dates from
 * publication dates, and flags uncertain geography as Needs Location Review.
 *
 * Rule-based by design in Phase 1 — the extraction service is a swappable
 * module; a smarter AI service can implement the same `extractCandidates`
 * interface later.
 */

import type { ConfidenceLevel, IntelligenceRecord, IntelCategory, SourceRecord } from '../../types';
import { COUNTRY_ALIASES, findGazetteer } from '../../data/gazetteer';
import {
  detectMode,
  extractCarriers,
  extractCommodity,
  extractContacts,
  extractDates,
  extractEquipment,
  extractEventType,
  extractIncoterm,
  extractRates,
  extractStatus,
  extractWeight,
  findLocationMentions,
  hasEventSignals,
  type LocationMention,
} from './fields';
import {
  candidatesFromMentions,
  resolveCountryBinding,
  resolveEventGeo,
  resolvePortGeo,
  resolveRouteGeo,
  resolveShipmentGeo,
  type GeoResolution,
} from './geo';

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/* ---------------------------- country detection --------------------------- */

const COUNTRY_NAMES: Record<string, string> = {};
for (const [alias, code] of Object.entries(COUNTRY_ALIASES)) {
  COUNTRY_NAMES[alias] = code;
}

function detectCountry(text: string): string | undefined {
  const t = text.toLowerCase();
  let best: { code: string; idx: number } | undefined;
  for (const [name, code] of Object.entries(COUNTRY_NAMES)) {
    // Word-boundary match only: "china" must not match inside "chinese".
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    const m = re.exec(t);
    if (m) {
      const idx = m.index + m[1].length;
      if (!best || idx < best.idx) best = { code, idx };
    }
  }
  return best?.code;
}

/* ------------------------------ classification ------------------------------ */

export interface Classification {
  category: IntelCategory;
  confidence: ConfidenceLevel;
  reason: string;
}

export function classifyText(text: string, mentions: LocationMention[]): Classification {
  const t = text.toLowerCase();
  const carriers = extractCarriers(text);
  const rates = extractRates(text);
  const equipment = extractEquipment(text);
  const commodity = extractCommodity(text);
  const country = detectCountry(text);
  const contacts = extractContacts(text);
  const chokeMention = mentions.some((m) => m.entry.kind === 'chokepoint');
  const polMention = mentions.find((m) => m.role === 'pol');
  const podMention = mentions.find((m) => m.role === 'pod');

  const shipmentSignals = [podMention, equipment.length > 0, commodity, /\bship(?:ment|ping)?\b|\bcargo\b|\barriv(?:e|als?|ing)\b/i.test(t)].filter(Boolean).length;

  /* 1. Maritime event: event signals + concrete place (chokepoint preferred) */
  if (hasEventSignals(text) && mentions.length > 0) {
    return {
      category: 'maritime_event',
      confidence: chokeMention ? 'explicit' : 'source-reported',
      reason: chokeMention
        ? 'Event signals at a named chokepoint/port.'
        : 'Event signals with a mentioned place — placement needs review.',
    };
  }

  /* 2. Agent / contact intelligence */
  if (contacts.emails.length > 0 && /\bagent|broker|forwarder|contact|representative|partner|office\b/i.test(t)) {
    return { category: 'agent_network', confidence: 'explicit', reason: 'Contact details + agent context.' };
  }

  /* 3. Active shipment: destination + cargo context */
  if (shipmentSignals >= 3 && (podMention || polMention || equipment.length > 0)) {
    return { category: 'shipment', confidence: 'explicit', reason: 'Destination + commodity/equipment detected.' };
  }

  /* 4. Rates / transit intelligence — anchored to a named place/port (mentions), not only a country */
  if ((rates.length > 0 || /\btransit time\b|\btt\b|\bfreight rate\b|\bquota?t?ion\b/i.test(t)) && shipmentSignals < 3) {
    const anchored = Boolean(country) || mentions.length > 0;
    if (carriers.length > 0 && anchored) {
      return {
        category: rates.length > 0 ? 'rates_transit' : 'carrier_insight',
        confidence: 'source-reported',
        reason: 'Carrier rate/transit data with a named location/route — scope preserved.',
      };
    }
    if (anchored) {
      return { category: 'rates_transit', confidence: 'source-reported', reason: 'Rate/transit information anchored to a named port/place.' };
    }
    return { category: 'rates_transit', confidence: 'low', reason: 'Rate-like content but no reliable country/port anchor.' };
  }

  /* 5. Country intelligence */
  if (country && /\bpreferred|best|competitiv|agents?|carrier|rates?|transit|notes?|market\b/i.test(t) && !/\bshipment\b/i.test(t)) {
    return { category: 'country_intel', confidence: 'source-reported', reason: 'Country context with logistics-insight wording.' };
  }

  /* 6. Carrier insight */
  if (carriers.length > 0 && /\b(prefers?|reliab|punctual|cheapest|competitive|service|schedule|frequency|sailings?)\b/i.test(t)) {
    return { category: 'carrier_insight', confidence: 'source-reported', reason: 'Carrier named with qualitative insight — scope preserved.' };
  }

  /* 7. Port information */
  const portMention = mentions.find((m) => m.entry.kind === 'port' || m.entry.kind === 'hub');
  if (portMention && /\bport|berth|terminal|crane|draft|operation|window|dwell|congestion\b/i.test(t)) {
    return { category: 'port_info', confidence: 'source-reported', reason: 'Port mentioned with operational wording.' };
  }

  /* 8. Everything else: general note */
  return { category: 'general_note', confidence: 'low', reason: 'No strong shipment/event/rate signals — kept as a general note.' };
}

/* ------------------------------- extraction -------------------------------- */

export interface ExtractionOutcome {
  source: SourceRecord;
  candidates: IntelligenceRecord[];
}

export interface SourceMeta {
  source_type: 'text' | 'url' | 'pdf';
  url?: string;
  fileReference?: string;
  title?: string;
  publisherOrAuthor?: string;
  publicationDate?: string;
}

/** Build the provenance record shared by the rule-based and LLM extractors. */
export function createSourceRecord(rawText: string, sourceMeta: SourceMeta): SourceRecord {
  const text = rawText.trim();
  return {
    source_id: uid('src'),
    source_type: sourceMeta.source_type,
    original_text_reference: text.slice(0, 400),
    original_url: sourceMeta.url,
    original_file_reference: sourceMeta.fileReference,
    title: sourceMeta.title,
    publisher_or_author: sourceMeta.publisherOrAuthor,
    publication_date: sourceMeta.publicationDate,
    submitted_at: new Date().toISOString(),
    extraction_status: 'extracted',
    extracted_text: text.slice(0, 8000),
  };
}

export function extractCandidates(rawText: string, sourceMeta: SourceMeta, presetSource?: SourceRecord): ExtractionOutcome {
  const text = rawText.trim();
  const created = new Date().toISOString();
  const source = presetSource ?? createSourceRecord(rawText, sourceMeta);

  const candidates: IntelligenceRecord[] = [];

  const processFragment = (fragment: string) => {
    const mentions = findLocationMentions(fragment);
    const cls = classifyText(fragment, mentions);
    const record = buildRecord(fragment, mentions, cls, source, created);
    // Deduplicate: same category + location + similar subject
    const dup = candidates.some(
      (c) =>
        c.category === record.category &&
        c.geo?.location_id === record.geo?.location_id &&
        c.country_code === record.country_code &&
        c.subject === record.subject
    );
    if (!dup && record) candidates.push(record);
  };

  if (text.length <= 600) {
    processFragment(text);
  } else {
    // long inputs: analyse meaningful paragraphs, but keep the order
    const paragraphs = text
      .split(/\n\s*\n|(?<=\.)\n(?=[A-Z])/)
      .map((p) => p.trim())
      .filter((p) => p.length >= 80);
    if (paragraphs.length === 0) {
      processFragment(text.slice(0, 2000));
    } else {
      paragraphs.slice(0, 12).forEach(processFragment);
    }
  }

  if (candidates.length === 0) {
    // Even an unclassifiable input must be visible in review, as a note.
    const cls: Classification = { category: 'general_note', confidence: 'low', reason: 'Nothing concrete could be extracted.' };
    candidates.push(buildRecord(text.slice(0, 400), [], cls, source, created));
  }

  return { source, candidates };
}

/* --------------------------- record construction ---------------------------- */

function buildRecord(
  fragment: string,
  mentions: LocationMention[],
  cls: Classification,
  source: SourceRecord,
  created: string
): IntelligenceRecord {
  const dates = extractDates(fragment);
  const carriers = extractCarriers(fragment);
  const country = detectCountry(fragment);
  const mode = detectMode(fragment);
  const commodity = extractCommodity(fragment);

  const base = {
    record_id: uid('rec'),
    category: cls.category,
    subject: deriveSubject(fragment, cls.category, mentions, carriers, commodity),
    country_code: country,
    source_id: source.source_id,
    publication_date: source.publication_date ?? dates.published,
    created_at: created,
    confidence: cls.confidence,
    extraction_note: `Extraction note: ${cls.reason}. Original scope preserved: "${firstSentence(fragment)}"`,
    missing_fields: [] as string[],
  };

  switch (cls.category) {
    case 'shipment': {
      const equipment = extractEquipment(fragment);
      const eq = equipment[0];
      const geo = resolveShipmentGeo(mentions);
      const pol = mentions.find((m) => m.role === 'pol');
      const pod = mentions.find((m) => m.role === 'pod');
      const missing: string[] = [];
      if (!pol) missing.push('POL');
      if (!pod) missing.push('POD');
      if (!commodity) missing.push('Commodity');
      if (equipment.length === 0 && !extractWeight(fragment)) missing.push('Equipment / weight');
      if (!dates.eta) missing.push('ETA');
      return {
        ...base,
        subject: deriveSubject(fragment, 'shipment', mentions, carriers, commodity),
        related_location: geo.binding.location_id,
        payload: {
          commodity,
          mode: mode === 'unknown' ? undefined : mode,
          pol: pol?.entry.id,
          pod: pod?.entry.id,
          shipping_line: carriers[0],
          equipment_type: eq?.type,
          quantity: eq?.quantity,
          weight: extractWeight(fragment),
          incoterm: extractIncoterm(fragment),
          status: extractStatus(fragment) ?? (dates.eta ? 'In Transit (inferred from ETA)' : undefined),
          etd: dates.etd,
          eta: dates.eta ?? dates.event,
        },
        geo: geo.binding,
        status: geo.resolved ? 'pending' : 'needs_location',
        missing_fields: missing,
      } as IntelligenceRecord;
    }

    case 'maritime_event': {
      const geo = resolveEventGeo(mentions);
      const missing: string[] = [];
      if (!dates.event) missing.push('Event date');
      if (!dates.published && !source.publication_date) missing.push('Publication date');
      if (carriers.length === 0 && !/\b(source|reported by|according to)\b/i.test(fragment)) missing.push('Source attribution');
      return {
        ...base,
        payload: {
          event_type: extractEventType(fragment),
          description: summarize(fragment),
          affected_area: mentions[0]?.entry.name ?? 'See description',
          event_date: dates.event,
          event_status: 'monitoring',
        },
        geo: geo.binding,
        status: geo.resolved ? 'pending' : 'needs_location',
        missing_fields: missing,
      } as IntelligenceRecord;
    }

    case 'country_intel': {
      const geo = resolveCountryBinding(country);
      return {
        ...base,
        payload: {
          preferred_carriers: carriers.length ? carriers : undefined,
          freight_insights: extractRates(fragment)[0] ? `Rates mentioned: ${extractRates(fragment).join('; ')}` : /\bcompetitive\b/i.test(fragment) ? 'Competitive rates reported' : undefined,
          transit_time_insights: extractTransitTime(fragment),
          logistics_notes: summarize(fragment),
          registered_agents: undefined,
        },
        geo: geo.binding,
        status: geo.resolved ? 'pending' : 'needs_location',
        missing_fields: country ? [] : ['Country'],
      } as IntelligenceRecord;
    }

    case 'rates_transit':
    case 'carrier_insight': {
      // Anchor to the mentioned port/place when there is one; country is only the fallback.
      const geo = mentions.length > 0 ? resolveRouteGeo(mentions) : resolveCountryBinding(country);
      const rates = extractRates(fragment);
      return {
        ...base,
        country_code: base.country_code ?? geo.binding.country_code,
        payload: {
          carrier: carriers[0],
          rate: rates[0],
          transit_time: extractTransitTime(fragment),
          route: mentions.length ? mentions.map((m) => m.entry.name).slice(0, 3).join(' → ') : country,
          scope_note: 'Claim scope: single reported comparison — not a general market ranking.',
        },
        geo: geo.binding,
        status: geo.resolved ? 'pending' : 'needs_location',
        missing_fields: [rates.length === 0 ? 'Rate value' : '', !extractTransitTime(fragment) ? 'Transit time' : ''].filter(Boolean),
      } as IntelligenceRecord;
    }

    case 'agent_network': {
      const contacts = extractContacts(fragment);
      const geo = resolveCountryBinding(country);
      return {
        ...base,
        payload: {
          company: extractCompany(fragment) ?? carriers[0],
          contact: [...contacts.emails, ...contacts.phones].slice(0, 2).join(' · '),
          location: mentions[0]?.entry.name,
        },
        geo: geo.binding,
        status: geo.resolved ? 'pending' : 'needs_location',
        missing_fields: country ? [] : ['Country'],
      } as IntelligenceRecord;
    }

    case 'port_info': {
      const geo = resolvePortGeo(mentions);
      return {
        ...base,
        payload: { note: summarize(fragment) },
        geo: geo.binding,
        status: geo.resolved ? 'pending' : 'needs_location',
      } as IntelligenceRecord;
    }

    default: {
      // general_note
      const anyMention = mentions.find((m) => m.entry.kind !== 'chokepoint');
      return {
        ...base,
        payload: { note: summarize(fragment) },
        geo: anyMention ? resolvePortGeo([anyMention]).binding : { ambiguous: true, candidates: candidatesFromMentions(mentions) },
        status: 'pending',
        missing_fields: ['This note is not linked to a specific location' ],
      } as IntelligenceRecord;
    }
  }
}

/* -------------------------------- helpers ---------------------------------- */

function firstSentence(text: string): string {
  const s = text.replace(/\s+/g, ' ').trim();
  const m = /^([\s\S]{0,180}?[.!?])\s/.exec(s);
  return (m ? m[1] : s.slice(0, 160)) || '(empty)';
}

function summarize(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, 220);
}

function deriveSubject(
  text: string,
  category: IntelCategory,
  mentions: LocationMention[],
  carriers: string[],
  commodity?: string
): string {
  const place = mentions.find((m) => m.role === 'pod') ?? mentions.find((m) => m.role === 'pol') ?? mentions[0];
  const placeName = place?.entry.name ?? detectCountry(text) ?? carriers[0] ?? 'General';
  switch (category) {
    case 'shipment':
      return `${placeName} — ${commodity ?? 'Cargo'} ${'arrivals'}`;
    case 'maritime_event':
      return `${placeName} — Maritime Alert`;
    case 'country_intel':
      return `${placeName} — Logistics Intelligence`;
    case 'rates_transit':
      return `${placeName} — Freight rates report`;
    case 'carrier_insight':
      return `${carriers[0] ?? placeName} — Carrier insight`;
    case 'agent_network':
      return `${placeName} — Agent / contact`;
    case 'port_info':
      return `${placeName} — Port information`;
    default:
      return `${placeName} — Logistics note`;
  }
}

function extractTransitTime(text: string): string | undefined {
  const m =
    /\btransit time\s*[:\-]?\s*([\d–-]+\s*(?:to|–|-)?\s*[\d]*\s*days?)\b/i.exec(text) ||
    /\btt\s*[:\-]?\s*([\d–-]+\s*days?)\b/i.exec(text) ||
    /\b(\d{1,2}\s*(?:to|–|-)\s*\d{1,2}\s*days?)\b/i.exec(text) ||
    /\b(\d{1,2}\s*days?)\b(?=.{0,30}\btransit\b)/i.exec(text);
  return m ? m[1] : undefined;
}

function extractCompany(text: string): string | undefined {
  const m =
    /([A-Z][A-Za-z&.,' ]{2,40}(?:Logistics|Shipping|Freight|Forwarding|Marine|Cargo|Lines|Agency|Agents?|Trading|Transport|Supply))\s*(?:Co\.?|Company|Ltd\.?|LLC|S\.A\.E\.?)?/.exec(text);
  return m ? m[0].trim() : undefined;
}
