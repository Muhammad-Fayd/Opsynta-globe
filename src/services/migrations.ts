/**
 * Versioned migrations for the AppData document.
 *
 * v1 -> v2 (current SCHEMA_VERSION = 2):
 *  - documents gain an explicit `schema_version` (and keep `version`
 *    updated to the same value for compatibility with the old export
 *    field),
 *  - every record gains a default `verification: { status: 'unverified' }`.
 *    Approval (status === 'approved') does NOT imply verification: old
 *    "Verified / Approved" status labels are split into "Approved"
 *    (publication state) + unverified state.
 *
 * Migration is intentionally minimal: it only adds missing structure so
 * that data from the previous contract survives untouched.
 */

import type { AppData, IntelligenceRecord } from '../types';
import { SCHEMA_VERSION } from '../types';
import type { ValidationIssue } from './validation';

export interface MigrationResult {
  ok: boolean;
  data?: AppData;
  errors: ValidationIssue[];
  fromVersion: number;
}

function asDoc(v: unknown): Record<string, unknown> | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  return v as Record<string, unknown>;
}

/** v1 -> v2 step: add verification defaults + normalize document shape. */
function stepV1ToV2(doc: Record<string, unknown>): Record<string, unknown> {
  const records = Array.isArray(doc.records) ? doc.records : [];
  const nextRecords = records.map((r) => {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return r;
    const rr = r as Record<string, unknown>;
    if (!rr.verification || typeof rr.verification !== 'object') {
      return { ...rr, verification: { status: 'unverified' } };
    }
    return rr;
  });
  return {
    ...doc,
    version: SCHEMA_VERSION,
    schema_version: SCHEMA_VERSION,
    records: nextRecords,
    sources: Array.isArray(doc.sources) ? doc.sources : [],
    customLocations: Array.isArray(doc.customLocations) ? doc.customLocations : [],
  };
}

/** Detect the document version: schema_version wins, else version, else 1. */
function detectVersion(raw: unknown): number {
  const d = asDoc(raw);
  if (!d) return 1;
  if (typeof d.schema_version === 'number') return d.schema_version;
  if (typeof d.version === 'number') return d.version;
  return 1;
}

export function migrateAppData(raw: unknown): MigrationResult {
  const version = detectVersion(raw);
  if (version > SCHEMA_VERSION) {
    return {
      ok: false,
      errors: [{ code: 'unsupported-version', path: 'data', message: `This export uses schema version ${version}, but only versions up to ${SCHEMA_VERSION} are supported.`, severity: 'error' }],
      fromVersion: version,
    };
  }
  if (version >= SCHEMA_VERSION) {
    return { ok: true, data: raw as AppData, fromVersion: version, errors: [] };
  }
  const doc = asDoc(raw);
  if (!doc) {
    return { ok: false, errors: [{ code: 'not-object', path: 'data', message: 'The data must be a JSON object.', severity: 'error' }], fromVersion: 1 };
  }
  const next = stepV1ToV2(doc);
  return { ok: true, data: next as unknown as AppData, fromVersion: version, errors: [] };
}
