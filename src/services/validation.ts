/**
 * Centralized data-integrity / schema validation.
 *
 * Everything that enters the store (loaded documents, imports, new
 * records/sources/custom locations from extraction or UI edits) goes
 * through here. The validator is deliberately strict on structure but
 * permissive on optional facts: an incomplete record (missing ETA, no
 * equipment, ambiguous location) is valid data - the review stage handles
 * those. It rejects malformed data so the store can never persist
 * structurally broken records.
 *
 * Rule set (schema version 2, see migrations.ts):
 *  - required record ids / subjects / statuses / enums,
 *  - category-specific payload shapes and value types,
 *  - geo coordinate ranges (latitude [-90,90], longitude [-180,180]),
 *  - referential integrity (source_id -> sources, geo.location_id ->
 *    gazetteer + custom locations),
 *  - duplicate ids inside a document,
 *  - verification metadata shape.
 *
 * Unknown extra keys are warnings (kept for future compatibility with the
 * Opsynta Network contract), not errors.
 */

import type {
  AppData,
  ConfidenceLevel,
  EventStatus,
  GazetteerEntry,
  IntelCategory,
  IntelligenceRecord,
  RecordStatus,
  SourceRecord,
  TransportMode,
  VerificationStatus,
  VerificationInfo,
} from '../types';
import { CATEGORY_LABEL, CONFIDENCE_LABEL, RATE_PROVIDER_TYPES, STATUS_LABEL, VERIFICATION_STATUSES } from '../types';

export interface ValidationIssue {
  code: string;
  path: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface ValidationResult {
  ok: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

/* ------------------------------- factories --------------------------------- */

function err(code: string, path: string, message: string): ValidationIssue {
  return { code, path, message, severity: 'error' };
}

function warn(code: string, path: string, message: string): ValidationIssue {
  return { code, path, message, severity: 'warning' };
}

function isoDateString(v: unknown): v is string {
  if (typeof v !== 'string') return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function validTimestamp(v: unknown): boolean {
  if (typeof v !== 'string' || !v) return false;
  return !Number.isNaN(Date.parse(v));
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/* ------------------------------- enums ------------------------------------- */

const CATEGORIES = Object.keys(CATEGORY_LABEL) as IntelCategory[];
const STATUS_VALUES = Object.keys(STATUS_LABEL) as RecordStatus[];
const CONFIDENCE_VALUES = Object.keys(CONFIDENCE_LABEL) as ConfidenceLevel[];
const VERIFICATION_STATUS_VALUES = VERIFICATION_STATUSES;

const MODES: TransportMode[] = ['sea', 'air', 'land', 'unknown'];
const EVENT_STATUS_VALUES: EventStatus[] = ['monitoring', 'active', 'resolved'];

const ISO2_RE = /^[A-Z]{2}$/;

/* ------------------------------ record field checks ----------------------- */

function checkString(obj: Record<string, unknown>, key: string, max: number, path: string, issues: ValidationIssue[], warnings: ValidationIssue[], required = false) {
  const v = obj[key];
  if (v === undefined || v === null) {
    if (required) issues.push(err('missing-' + key, path + '.' + key, `Field "${key}" is required.`));
    return;
  }
  if (typeof v !== 'string') {
    issues.push(err('bad-' + key, path + '.' + key, `Field "${key}" must be a string.`));
    return;
  }
  if (v.trim().length === 0) {
    issues.push(err('empty-' + key, path + '.' + key, `Field "${key}" must not be empty.`));
    return;
  }
  if (v.length > max) {
    issues.push(err('too-long-' + key, path + '.' + key, `Field "${key}" exceeds ${max} characters.`));
  }
}

function checkOptionalString(obj: Record<string, unknown>, key: string, max: number, path: string, issues: ValidationIssue[], warnings: ValidationIssue[]) {
  const v = obj[key];
  if (v === undefined || v === null) return;
  if (typeof v !== 'string') {
    issues.push(err('bad-' + key, path + '.' + key, `Field "${key}" must be a string or null.`));
    return;
  }
  if (v.trim().length === 0) return; // empty string is treated as absent
  if (v.length > max) {
    issues.push(err('too-long-' + key, path + '.' + key, `Field "${key}" exceeds ${max} characters.`));
  }
}

function checkEnum(obj: Record<string, unknown>, key: string, allowed: readonly string[], path: string, issues: ValidationIssue[]) {
  const v = obj[key];
  if (v === undefined || v === null) return;
  if (typeof v !== 'string' || !allowed.includes(v)) {
    issues.push(err('bad-' + key, path + '.' + key, `Field "${key}" must be one of: ${allowed.join(', ')}.`));
  }
}

function checkNumber(obj: Record<string, unknown>, key: string, path: string, issues: ValidationIssue[], min = -Infinity) {
  const v = obj[key];
  if (v === undefined || v === null) return;
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min) {
    issues.push(err('bad-' + key, path + '.' + key, `Field "${key}" must be a finite number${min === -Infinity ? '' : ` >= ${min}`}.`));
  }
}

function checkDateField(obj: Record<string, unknown>, key: string, path: string, issues: ValidationIssue[]) {
  const v = obj[key];
  if (v === undefined || v === null) return;
  if (typeof v !== 'string' || !isoDateString(v)) {
    issues.push(err('bad-' + key, path + '.' + key, `Field "${key}" must be a valid ISO date (YYYY-MM-DD).`));
  }
}

/* ------------------------------ payload checks ----------------------------- */

function payloadKeys(category: IntelCategory): string[] {
  switch (category) {
    case 'shipment':
      return ['commodity', 'mode', 'pol', 'pod', 'shipping_line', 'equipment_type', 'quantity', 'weight', 'incoterm', 'status', 'etd', 'eta'];
    case 'country_intel':
      return ['preferred_carriers', 'freight_insights', 'transit_time_insights', 'logistics_notes', 'registered_agents'];
    case 'maritime_event':
      return ['event_type', 'description', 'affected_area', 'event_date', 'event_status', 'expiry_date'];
    case 'rates_transit':
    case 'carrier_insight':
      return ['carrier', 'provider_type', 'rate', 'transit_time', 'route', 'scope_note'];
    case 'agent_network':
      return ['company', 'contact', 'location'];
    case 'port_info':
      return ['note', 'restrictions'];
    default:
      return ['note'];
  }
}

function validatePayload(category: IntelCategory, payload: Record<string, unknown>, path: string, issues: ValidationIssue[], warnings: ValidationIssue[]): void {
  const known = new Set(payloadKeys(category));
  for (const k of Object.keys(payload)) {
    if (!known.has(k)) {
      warnings.push(warn('unknown-payload-key', `${path}.${k}`, `Unknown field "${k}" for category ${category} (kept for forward compatibility).`));
    }
  }

  switch (category) {
    case 'shipment': {
      checkString(payload, 'commodity', 200, path, issues, warnings);
      checkEnum(payload, 'mode', MODES as unknown as string[], path, issues);
      checkOptionalString(payload, 'pol', 120, path, issues, warnings);
      checkOptionalString(payload, 'pod', 120, path, issues, warnings);
      checkOptionalString(payload, 'shipping_line', 120, path, issues, warnings);
      checkOptionalString(payload, 'equipment_type', 120, path, issues, warnings);
      checkOptionalString(payload, 'weight', 120, path, issues, warnings);
      checkOptionalString(payload, 'incoterm', 80, path, issues, warnings);
      checkOptionalString(payload, 'status', 120, path, issues, warnings);
      checkNumber(payload, 'quantity', path, issues, 0);
      checkDateField(payload, 'etd', path, issues);
      checkDateField(payload, 'eta', path, issues);
      break;
    }
    case 'country_intel': {
      if (payload.preferred_carriers !== undefined) {
        if (!Array.isArray(payload.preferred_carriers) || payload.preferred_carriers.some((x) => typeof x !== 'string')) {
          issues.push(err('bad-preferred_carriers', path + '.preferred_carriers', 'Field "preferred_carriers" must be an array of strings.'));
        } else if (payload.preferred_carriers.length > 10) {
          issues.push(err('bad-preferred_carriers', path + '.preferred_carriers', 'Field "preferred_carriers" must have at most 10 items.'));
        }
      }
      checkOptionalString(payload, 'freight_insights', 300, path, issues, warnings);
      checkOptionalString(payload, 'transit_time_insights', 300, path, issues, warnings);
      checkOptionalString(payload, 'logistics_notes', 500, path, issues, warnings);
      checkNumber(payload, 'registered_agents', path, issues, 0);
      break;
    }
    case 'maritime_event': {
      checkOptionalString(payload, 'event_type', 120, path, issues, warnings);
      checkOptionalString(payload, 'description', 600, path, issues, warnings);
      checkOptionalString(payload, 'affected_area', 160, path, issues, warnings);
      checkDateField(payload, 'event_date', path, issues);
      checkDateField(payload, 'expiry_date', path, issues);
      checkEnum(payload, 'event_status', EVENT_STATUS_VALUES as unknown as string[], path, issues);
      break;
    }
    case 'rates_transit':
    case 'carrier_insight': {
      checkOptionalString(payload, 'carrier', 120, path, issues, warnings);
      checkEnum(payload, 'provider_type', RATE_PROVIDER_TYPES as unknown as string[], path, issues);
      checkOptionalString(payload, 'rate', 160, path, issues, warnings);
      checkOptionalString(payload, 'transit_time', 160, path, issues, warnings);
      checkOptionalString(payload, 'route', 200, path, issues, warnings);
      checkOptionalString(payload, 'scope_note', 300, path, issues, warnings);
      break;
    }
    case 'agent_network': {
      checkOptionalString(payload, 'company', 120, path, issues, warnings);
      checkOptionalString(payload, 'contact', 200, path, issues, warnings);
      checkOptionalString(payload, 'location', 120, path, issues, warnings);
      break;
    }
    case 'port_info': {
      checkOptionalString(payload, 'note', 500, path, issues, warnings);
      checkOptionalString(payload, 'restrictions', 300, path, issues, warnings);
      break;
    }
    default:
      checkOptionalString(payload, 'note', 600, path, issues, warnings);
      break;
  }
}

/* ------------------------------ geo checks --------------------------------- */

function validateGeo(geo: unknown, path: string, ctx: RecordValidationContext, issues: ValidationIssue[], warnings: ValidationIssue[]): void {
  if (!isPlainObject(geo)) {
    issues.push(err('bad-geo', path, 'Field "geo" must be an object.'));
    return;
  }
  if (geo.location_id !== undefined) {
    if (typeof geo.location_id !== 'string' || geo.location_id.trim().length === 0) {
      issues.push(err('bad-geo.location_id', `${path}.location_id`, 'geo.location_id must be a non-empty string.'));
    } else if (ctx.locationIds && !ctx.locationIds.has(geo.location_id)) {
      issues.push(err('unknown-location', `${path}.location_id`, `geo.location_id "${geo.location_id}" does not match any gazetteer or custom location.`));
    }
  }
  if (geo.country_code !== undefined) {
    if (typeof geo.country_code !== 'string' || !ISO2_RE.test(geo.country_code)) {
      issues.push(err('bad-geo.country_code', `${path}.country_code`, 'geo.country_code must be a two-letter uppercase ISO code.'));
    }
  }
  for (const key of ['latitude', 'longitude'] as const) {
    const v = geo[key];
    if (v === undefined || v === null) continue;
    const inRange = typeof v === 'number' && Number.isFinite(v) && (key === 'latitude' ? (v >= -90 && v <= 90) : (v >= -180 && v <= 180));
    if (!inRange) {
      issues.push(err(`bad-geo.${key}`, `${path}.${key}`, `geo.${key} must be a finite number within range.`));
    }
  }
  if (geo.ambiguous !== undefined && typeof geo.ambiguous !== 'boolean') {
    issues.push(err('bad-geo.ambiguous', `${path}.ambiguous`, 'geo.ambiguous must be a boolean.'));
  }
  if (geo.candidates !== undefined) {
    if (!Array.isArray(geo.candidates) || geo.candidates.some((c) => !isPlainObject(c))) {
      issues.push(err('bad-geo.candidates', `${path}.candidates`, 'geo.candidates must be an array of objects.'));
    }
  }
}

/* ----------------------------- record checks -------------------------------- */

export interface RecordValidationContext {
  sourceIds?: Set<string>;
  locationIds?: Set<string>;
}

export function validateRecord(raw: unknown, ctx: RecordValidationContext = {}): ValidationResult {
  const issues: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  if (!isPlainObject(raw)) {
    return { ok: false, errors: [err('record-not-object', 'record', 'Each record must be a JSON object.')], warnings };
  }
  const r = raw as Record<string, unknown>;

  if (typeof r.record_id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,119}$/.test(r.record_id)) {
    issues.push(err('bad-record-id', 'record.record_id', 'record_id must be a non-empty string (letters, digits, ., _, -, :; max 120).'));
  }
  if (typeof r.subject !== 'string' || r.subject.trim().length === 0 || r.subject.length > 200) {
    issues.push(err('bad-subject', 'record.subject', 'subject must be a non-empty string of at most 200 characters.'));
  }
  if (!CATEGORIES.includes(r.category as IntelCategory)) {
    issues.push(err('bad-category', 'record.category', `category must be one of: ${CATEGORIES.join(', ')}.`));
  }
  if (!STATUS_VALUES.includes(r.status as RecordStatus)) {
    issues.push(err('bad-status', 'record.status', `status must be one of: ${STATUS_VALUES.join(', ')}.`));
  }
  if (!CONFIDENCE_VALUES.includes(r.confidence as ConfidenceLevel)) {
    issues.push(err('bad-confidence', 'record.confidence', `confidence must be one of: ${CONFIDENCE_VALUES.join(', ')}.`));
  }
  if (r.payload !== undefined) {
    if (!isPlainObject(r.payload)) {
      issues.push(err('bad-payload', 'record.payload', 'payload must be an object.'));
    } else {
      validatePayload((r.category as IntelCategory) ?? 'general_note', r.payload, 'record.payload', issues, warnings);
    }
  }
  if (r.geo !== undefined) {
    validateGeo(r.geo, 'record.geo', ctx, issues, warnings);
  }
  if (r.source_id !== undefined) {
    if (typeof r.source_id !== 'string' || r.source_id.trim().length === 0) {
      issues.push(err('bad-source-id', 'record.source_id', 'source_id must be a non-empty string.'));
    } else if (ctx.sourceIds && !ctx.sourceIds.has(r.source_id)) {
      issues.push(err('unknown-source', 'record.source_id', `source_id "${r.source_id}" does not match any source.`));
    }
  }
  if (r.created_at !== undefined && !validTimestamp(r.created_at)) {
    issues.push(err('bad-created-at', 'record.created_at', 'created_at must be an ISO date/timestamp string.'));
  }
  if (r.publication_date !== undefined && r.publication_date !== null && !isoDateString(r.publication_date) && !validTimestamp(r.publication_date)) {
    issues.push(err('bad-publication-date', 'record.publication_date', 'publication_date must be an ISO date or timestamp.'));
  }
  if (r.last_updated !== undefined && r.last_updated !== null && !validTimestamp(r.last_updated)) {
    issues.push(err('bad-last-updated', 'record.last_updated', 'last_updated must be an ISO date/timestamp string.'));
  }
  if (r.extraction_note !== undefined) checkOptionalString(r, 'extraction_note', 4000, 'record', issues, warnings);
  if (r.missing_fields !== undefined) {
    if (!Array.isArray(r.missing_fields) || r.missing_fields.some((x) => typeof x !== 'string')) {
      issues.push(err('bad-missing-fields', 'record.missing_fields', 'missing_fields must be an array of strings.'));
    }
  }
  if (r.related_location !== undefined) checkOptionalString(r, 'related_location', 120, 'record', issues, warnings);
  if (r.related_company !== undefined) checkOptionalString(r, 'related_company', 120, 'record', issues, warnings);
  if (r.isDemo !== undefined && typeof r.isDemo !== 'boolean') {
    issues.push(err('bad-is-demo', 'record.isDemo', 'isDemo must be a boolean.'));
  }
  if (r.verification !== undefined) {
    validateVerification(r.verification, 'record.verification', issues, warnings);
  }

  return { ok: issues.length === 0, errors: issues, warnings };
}

function validateVerification(v: unknown, path: string, issues: ValidationIssue[], warnings: ValidationIssue[]): void {
  if (!isPlainObject(v)) {
    issues.push(err('bad-verification', path, 'verification must be an object.'));
    return;
  }
  if (typeof v.status !== 'string' || !VERIFICATION_STATUS_VALUES.includes(v.status as VerificationStatus)) {
    issues.push(err('bad-verification.status', `${path}.status`, `status must be one of: ${VERIFICATION_STATUS_VALUES.join(', ')}.`));
  }
  if (v.verified_at !== undefined && v.verified_at !== null && !validTimestamp(v.verified_at)) {
    issues.push(err('bad-verification.verified_at', `${path}.verified_at`, 'verified_at must be an ISO date/timestamp.'));
  }
  for (const key of ['verified_by', 'basis', 'note'] as const) {
    if (v[key] !== undefined && v[key] !== null && typeof v[key] !== 'string') {
      issues.push(err(`bad-verification.${key}`, `${path}.${key}`, `${key} must be a string or null.`));
    }
  }
  if (typeof v.status === 'string' && VERIFICATION_STATUS_VALUES.includes(v.status as VerificationStatus) && v.status !== 'verified' && v.status !== 'disputed') {
    warnings.push(warn('verification-unverified-only', `${path}.status`, 'Only "verified" and "disputed" carry verification metadata; "unverified" is the default state.'));
  }
}

/* ----------------------------- source / location ------------------------- */

export function validateSource(raw: unknown, path = 'source'): ValidationResult {
  const issues: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  if (!isPlainObject(raw)) {
    return { ok: false, errors: [err('source-not-object', path, 'Each source must be a JSON object.')], warnings };
  }
  if (typeof raw.source_id !== 'string' || raw.source_id.trim().length === 0) {
    issues.push(err('bad-source-id', `${path}.source_id`, 'source_id must be a non-empty string.'));
  }
  if (typeof raw.source_type !== 'string' || !['text', 'url', 'pdf', 'demo'].includes(raw.source_type)) {
    issues.push(err('bad-source-type', `${path}.source_type`, 'source_type must be one of: text, url, pdf, demo.'));
  }
  if (!validTimestamp(raw.submitted_at)) {
    issues.push(err('bad-submitted-at', `${path}.submitted_at`, 'submitted_at must be an ISO date/timestamp.'));
  }
  if (raw.extraction_status !== undefined && (typeof raw.extraction_status !== 'string' || !['extracted', 'failed', 'inaccessible', 'demo'].includes(raw.extraction_status))) {
    issues.push(err('bad-extraction-status', `${path}.extraction_status`, 'extraction_status must be one of: extracted, failed, inaccessible, demo.'));
  }
  checkOptionalString(raw, 'original_text_reference', 400, path, issues, warnings);
  checkOptionalString(raw, 'original_url', 500, path, issues, warnings);
  checkOptionalString(raw, 'original_file_reference', 300, path, issues, warnings);
  checkOptionalString(raw, 'title', 300, path, issues, warnings);
  checkOptionalString(raw, 'publisher_or_author', 300, path, issues, warnings);
  if (raw.publication_date !== undefined && raw.publication_date !== null && !isoDateString(raw.publication_date) && !validTimestamp(raw.publication_date)) {
    issues.push(err('bad-publication-date', `${path}.publication_date`, 'publication_date must be an ISO date or timestamp.'));
  }
  if (raw.extracted_text !== undefined && typeof raw.extracted_text !== 'string') {
    issues.push(err('bad-extracted-text', `${path}.extracted_text`, 'extracted_text must be a string.'));
  }
  return { ok: issues.length === 0, errors: issues, warnings };
}

export function validateCustomLocation(raw: unknown, path = 'customLocation'): ValidationResult {
  const issues: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  if (!isPlainObject(raw)) {
    return { ok: false, errors: [err('location-not-object', path, 'Each custom location must be a JSON object.')], warnings };
  }
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    issues.push(err('bad-location-id', `${path}.id`, 'id must be a non-empty string.'));
  }
  if (typeof raw.name !== 'string' || raw.name.trim().length === 0) {
    issues.push(err('bad-location-name', `${path}.name`, 'name must be a non-empty string.'));
  }
  if (raw.kind !== undefined && (typeof raw.kind !== 'string' || !['port', 'city', 'chokepoint', 'hub'].includes(raw.kind))) {
    issues.push(err('bad-location-kind', `${path}.kind`, 'kind must be one of: port, city, chokepoint, hub.'));
  }
  for (const key of ['latitude', 'longitude'] as const) {
    const v = raw[key];
    if (v !== undefined && (typeof v !== 'number' || !Number.isFinite(v) || (key === 'latitude' && (v < -90 || v > 90)) || (key === 'longitude' && (v < -180 || v > 180)))) {
      issues.push(err(`bad-location.${key}`, `${path}.${key}`, `${key} must be a finite number within range.`));
    }
  }
  if (raw.country !== undefined && (typeof raw.country !== 'string' || !ISO2_RE.test(raw.country))) {
    issues.push(err('bad-location.country', `${path}.country`, 'country must be a two-letter uppercase ISO code.'));
  }
  if (raw.aliases !== undefined) {
    if (!Array.isArray(raw.aliases) || raw.aliases.some((x) => typeof x !== 'string')) {
      issues.push(err('bad-location.aliases', `${path}.aliases`, 'aliases must be an array of strings.'));
    }
  }
  return { ok: issues.length === 0, errors: issues, warnings };
}

/* --------------------------- critical fields ------------------------------- */

export interface CriticalFieldStatus {
  key: string;
  label: string;
  missing: boolean;
}

type CriticalRule = { key: string; label: string; missing: (r: IntelligenceRecord) => boolean };

const CRITICAL_RULES: Record<IntelCategory, CriticalRule[]> = {
  shipment: [
    { key: 'pol', label: 'Origin port (POL)', missing: (r) => !Boolean((r.payload as any)?.pol) },
    { key: 'pod', label: 'Destination port (POD)', missing: (r) => !Boolean((r.payload as any)?.pod) },
    { key: 'commodity', label: 'Commodity', missing: (r) => !Boolean((r.payload as any)?.commodity) },
    { key: 'timing', label: 'ETA or ETD', missing: (r) => !Boolean((r.payload as any)?.eta || (r.payload as any)?.etd) },
    { key: 'equipment', label: 'Equipment / weight', missing: (r) => !Boolean((r.payload as any)?.equipment_type || (r.payload as any)?.weight) },
  ],
  country_intel: [
    { key: 'country', label: 'Country (ISO2)', missing: (r) => !Boolean(r.country_code) },
    {
      key: 'insight',
      label: 'Logistics insight',
      missing: (r) => !Boolean((r.payload as any)?.logistics_notes || (r.payload as any)?.freight_insights || (r.payload as any)?.transit_time_insights || (Array.isArray((r.payload as any)?.preferred_carriers) && (r.payload as any).preferred_carriers.length > 0)),
    },
  ],
  carrier_insight: [
    { key: 'carrier', label: 'Carrier', missing: (r) => !Boolean((r.payload as any)?.carrier) },
    {
      key: 'rate_or_scope',
      label: 'Rate / scope note',
      missing: (r) => !Boolean((r.payload as any)?.rate || (r.payload as any)?.transit_time || (r.payload as any)?.route || (r.payload as any)?.scope_note),
    },
  ],
  port_info: [{ key: 'note', label: 'Port note', missing: (r) => !Boolean((r.payload as any)?.note) }],
  agent_network: [
    { key: 'company', label: 'Company', missing: (r) => !Boolean((r.payload as any)?.company) },
    { key: 'contact', label: 'Contact', missing: (r) => !Boolean((r.payload as any)?.contact) },
  ],
  rates_transit: [
    { key: 'carrier', label: 'Carrier', missing: (r) => !Boolean((r.payload as any)?.carrier) },
    {
      key: 'rate_or_scope',
      label: 'Rate / scope note',
      missing: (r) => !Boolean((r.payload as any)?.rate || (r.payload as any)?.transit_time || (r.payload as any)?.route || (r.payload as any)?.scope_note),
    },
  ],
  maritime_event: [
    { key: 'event_type', label: 'Event type', missing: (r) => !Boolean((r.payload as any)?.event_type) },
    { key: 'description', label: 'Description', missing: (r) => !Boolean((r.payload as any)?.description) },
    { key: 'event_date', label: 'Event date', missing: (r) => !Boolean((r.payload as any)?.event_date) },
  ],
  general_note: [{ key: 'note', label: 'Note', missing: (r) => !Boolean((r.payload as any)?.note) }],
};

export function criticalFieldStatuses(record: IntelligenceRecord): CriticalFieldStatus[] {
  return CRITICAL_RULES[record.category]?.map((rule) => ({ key: rule.key, label: rule.label, missing: rule.missing(record) })) ?? [];
}

export function missingCriticalFields(record: IntelligenceRecord): string[] {
  return criticalFieldStatuses(record).filter((c) => c.missing).map((c) => c.label);
}

/* ----------------------------- verification queries ----------------------- */

export function getVerification(record: IntelligenceRecord): VerificationInfo {
  return record.verification ?? { status: 'unverified' };
}

export function isVerified(record: IntelligenceRecord): boolean {
  return getVerification(record).status === 'verified';
}

export function isVerificationComplete(record: IntelligenceRecord): boolean {
  return missingCriticalFields(record).length === 0;
}

/* ------------------------------ app data ----------------------------------- */

export function validateAppData(raw: unknown, locationIds?: Set<string>): ValidationResult {
  const issues: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  if (!isPlainObject(raw)) {
    return { ok: false, errors: [err('appdata-not-object', 'data', 'The data document must be a JSON object.')], warnings };
  }
  if (!Array.isArray(raw.records)) {
    issues.push(err('bad-records', 'data.records', 'data.records must be an array.'));
  }
  if (!Array.isArray(raw.sources)) {
    issues.push(err('bad-sources', 'data.sources', 'data.sources must be an array.'));
  }
  if (!Array.isArray(raw.customLocations)) {
    issues.push(err('bad-customLocations', 'data.customLocations', 'data.customLocations must be an array.'));
  }
  if (raw.schema_version !== undefined && typeof raw.schema_version !== 'number') {
    issues.push(err('bad-schema_version', 'data.schema_version', 'schema_version must be a number.'));
  }

  const sources = (raw.sources as unknown[] | undefined) ?? [];
  const sourceIds = new Set<string>();
  for (const [i, src] of sources.entries()) {
    const res = validateSource(src, `data.sources[${i}]`);
    if (!res.ok) issues.push(...res.errors);
    warnings.push(...res.warnings);
    if (isPlainObject(src) && typeof src.source_id === 'string') {
      if (sourceIds.has(src.source_id)) {
        issues.push(err('duplicate-source-id', `data.sources[${i}].source_id`, `Duplicate source_id "${src.source_id}".`));
      }
      sourceIds.add(src.source_id);
    }
  }

  const recordIds = new Set<string>();
  for (const [i, rec] of ((raw.records as unknown[]) ?? []).entries()) {
    const res = validateRecord(rec, { sourceIds, locationIds });
    if (!res.ok) issues.push(...res.errors);
    warnings.push(...res.warnings);
    if (isPlainObject(rec) && typeof rec.record_id === 'string') {
      if (recordIds.has(rec.record_id)) {
        issues.push(err('duplicate-record-id', `data.records[${i}].record_id`, `Duplicate record_id "${rec.record_id}".`));
      }
      recordIds.add(rec.record_id);
    }
  }

  for (const [i, loc] of ((raw.customLocations as unknown[]) ?? []).entries()) {
    const res = validateCustomLocation(loc, `data.customLocations[${i}]`);
    if (!res.ok) issues.push(...res.errors);
    warnings.push(...res.warnings);
  }

  return { ok: issues.length === 0, errors: issues, warnings };
}

