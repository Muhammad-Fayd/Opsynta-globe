/**
 * Opsynta data store — lightweight local persistence adapter (Section 14).
 *
 * Responsibilities:
 *  - Hold records / sources / custom locations in one AppData document.
 *  - Persist to localStorage so approved records survive a page refresh.
 *  - Publish change events so React components can subscribe without prop drilling.
 *  - Provide derived view models (markers, routes, popups data) for the globe.
 *  - Keep a small undo stack for destructive corrections (Section 11).
 *
 * Data integrity: every document (load, import, mutation) is validated
 * against the centralized schema in src/services/validation.ts; imports are
 * atomic (a rejected import leaves the store untouched). Versioned
 * migrations live in src/services/migrations.ts (schema version 2 adds the
 * explicit `verification` state; approval no longer implies verification).
 *
 * The public surface deliberately mirrors a future API adapter: when the
 * Opsynta Network arrives, this module can be replaced with async fetches
 * against the same shape without touching the visual components.
 */

import type {
  AppData,
  CommandResult,
  CountryIntelItem,
  EventPopupData,
  GazetteerEntry,
  IntelligenceRecord,
  MarkerView,
  RecordStatus,
  RouteView,
  ShipmentPopupItem,
  SourceRecord,
  UndoAction,
  VerificationInfo,
} from '../types';
import { createDemoData } from '../data/demo';
import { amTrackerRecords, amTrackerSource } from '../data/amTracker';
import { GAZETTEER, GAZETTEER_BY_ID } from '../data/gazetteer';
import { SCHEMA_VERSION } from '../types';
import { migrateAppData } from './migrations';
import {
  missingCriticalFields,
  validateAppData,
  validateRecord,
  validateSource,
  validateCustomLocation,
} from './validation';

const STORAGE_KEY = 'opsynta-globe-v1';
const INVALID_BACKUP_KEY = 'opsynta-globe-v1-corrupt-backup';
/** One-time seed marker for the AM Logistics tracker extract. */
const AM_TRACKER_SEED_FLAG = 'opsynta-globe-seeded-am-tracker-v1';
const UNDO_LIMIT = 8;
/** Import files larger than this are rejected (JSON parse would be wasteful). */
const MAX_IMPORT_CHARS = 5 * 1024 * 1024;

type Listener = () => void;

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function emptyDoc(): AppData {
  return {
    version: SCHEMA_VERSION,
    schema_version: SCHEMA_VERSION,
    records: [],
    sources: [],
    customLocations: [],
    savedAt: new Date().toISOString(),
  };
}

class OpsyntaStore {
  private data: AppData;
  private listeners = new Set<Listener>();
  private undoStack: UndoAction[] = [];
  private undoListeners = new Set<Listener>();

  constructor() {
    this.data = this.load() ?? createDemoData();
    this.seedAmTrackerOnce();
  }

  /**
   * One-time merge of the AM Logistics tracker extract
   * (src/data/amTracker.ts). Runs once per browser profile, even when a
   * previously saved document already exists, so the tracker appears without
   * overwriting user data. Afterwards it is ordinary user data: editable,
   * archivable and removable via CLEAR ALL.
   */
  private seedAmTrackerOnce(): void {
    let alreadySeeded = false;
    try {
      alreadySeeded = localStorage.getItem(AM_TRACKER_SEED_FLAG) === '1';
    } catch {
      /* storage unavailable - seed in memory only */
    }
    if (alreadySeeded) return;
    const existingRecordIds = new Set(this.data.records.map((r) => r.record_id));
    const additions = amTrackerRecords.filter((r) => !existingRecordIds.has(r.record_id));
    const hasSource = this.data.sources.some((s) => s.source_id === amTrackerSource.source_id);
    if (additions.length === 0 && hasSource) {
      this.markAmTrackerSeeded();
      return;
    }
    const next: AppData = {
      ...this.data,
      version: SCHEMA_VERSION,
      schema_version: SCHEMA_VERSION,
      records: [...this.data.records, ...additions],
      sources: hasSource ? this.data.sources : [...this.data.sources, amTrackerSource],
      savedAt: new Date().toISOString(),
    };
    const val = validateAppData(next, this.locationIdSetOf(next.customLocations));
    if (!val.ok) {
      console.warn(
        '[opsynta] AM tracker seed failed validation:',
        val.errors.slice(0, 3).map((e) => `${e.path}: ${e.message}`).join(' | ')
      );
      return;
    }
    this.data = next;
    this.persist();
    this.markAmTrackerSeeded();
  }

  private markAmTrackerSeeded(): void {
    try {
      localStorage.setItem(AM_TRACKER_SEED_FLAG, '1');
    } catch {
      /* ignore - best effort marker */
    }
  }

  /* ------------------------------ persistence ---------------------------- */

  private load(): AppData | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      const mig = migrateAppData(parsed);
      if (!mig.ok || !mig.data) {
        this.saveCorruptBackup(raw);
        return null;
      }
      const locIds = this.locationIdSetOf(mig.data.customLocations);
      const val = validateAppData(mig.data, locIds);
      if (!val.ok) {
        this.saveCorruptBackup(raw);
        return null;
      }
      return mig.data;
    } catch {
      this.saveCorruptBackup(''); // corrupt JSON
      return null;
    }
  }

  private saveCorruptBackup(raw: string) {
    try {
      localStorage.setItem(INVALID_BACKUP_KEY, raw);
    } catch {
      /* ignore - backup is best effort */
    }
  }

  private persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (err) {
      console.warn('[opsynta] localStorage write failed - records stay in memory only:', err);
    }
  }

  /* ------------------------------ reactivity ------------------------------ */

  subscribe = (listener: Listener) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  subscribeUndo = (listener: Listener) => {
    this.undoListeners.add(listener);
    return () => {
      this.undoListeners.delete(listener);
    };
  };

  getSnapshot = (): AppData => this.data;
  getUndoSnapshot = (): UndoAction[] => this.undoStack;

  private emit() {
    this.persist();
    // Publish a fresh object reference so subscribers (useSyncExternalStore +
    // memos keyed on the document) reliably see the change.
    this.data = { ...this.data };
    this.listeners.forEach((l) => l());
  }

  private emitUndo() {
    this.undoListeners.forEach((l) => l());
  }

  /* ------------------------------ validation ------------------------------ */

  /** Location ids available for geo.location_id referential checks. */
  private locationIdSet(): Set<string> {
    return this.locationIdSetOf(this.data.customLocations);
  }

  private locationIdSetOf(customLocations: GazetteerEntry[]): Set<string> {
    const ids = new Set<string>(GAZETTEER.map((l) => l.id));
    for (const l of customLocations ?? []) ids.add(l.id);
    return ids;
  }

  /** Validate a candidate document; returns false (and warns) on failure. */
  private commit(next: AppData): boolean {
    const val = validateAppData(next, this.locationIdSetOf(next.customLocations));
    if (!val.ok) {
      console.warn('[opsynta] rejected invalid data:', val.errors.slice(0, 5).map((e) => `${e.path}: ${e.message}`).join(' | '));
      return false;
    }
    this.data = next;
    this.emit();
    return true;
  }

  /* ------------------------------ accessors ------------------------------ */

  get records(): IntelligenceRecord[] {
    return this.data.records;
  }

  get sources(): SourceRecord[] {
    return this.data.sources;
  }

  record(id: string): IntelligenceRecord | undefined {
    return this.data.records.find((r) => r.record_id === id);
  }

  source(id?: string): SourceRecord | undefined {
    if (!id) return undefined;
    return this.data.sources.find((s) => s.source_id === id);
  }

  sourceLabel(record: IntelligenceRecord): string {
    const s = this.source(record.source_id);
    if (!s) return record.isDemo ? 'Demo dataset' : 'No source';
    switch (s.source_type) {
      case 'url':
        return `Web: ${s.title || s.original_url || s.source_id}`;
      case 'pdf':
        return `PDF: ${s.original_file_reference || s.title || s.source_id}`;
      case 'demo':
        return 'Demo dataset (illustrative)';
      default:
        return s.title ? `Text: ${s.title}` : 'Pasted text';
    }
  }

  /* ------------------------------ mutations ------------------------------ */

  /** Add extracted records + their sources in one go (from the review stage). */
  addRecords(sources: SourceRecord | SourceRecord[], records: IntelligenceRecord[]): boolean {
    const sourceList = Array.isArray(sources) ? sources : [sources];
    // Validate every source first (atomic).
    for (const s of sourceList) {
      const res = validateSource(s);
      if (!res.ok) return false;
    }
    const next: AppData = {
      version: SCHEMA_VERSION,
      schema_version: SCHEMA_VERSION,
      records: [...this.data.records, ...records],
      sources: this.mergeSources(sourceList),
      customLocations: this.data.customLocations,
      savedAt: new Date().toISOString(),
    };
    return this.commit(next);
  }

  private mergeSources(newSources: SourceRecord[]): SourceRecord[] {
    const out = [...this.data.sources];
    for (const s of newSources) {
      if (!out.some((x) => x.source_id === s.source_id)) out.push(s);
    }
    return out;
  }

  addSource(source: SourceRecord): boolean {
    const res = validateSource(source);
    if (!res.ok) return false;
    const next: AppData = {
      version: SCHEMA_VERSION,
      schema_version: SCHEMA_VERSION,
      records: this.data.records,
      sources: this.mergeSources([source]),
      customLocations: this.data.customLocations,
      savedAt: new Date().toISOString(),
    };
    return this.commit(next);
  }

  updateRecord(id: string, patch: Partial<IntelligenceRecord>, description?: string): boolean {
    const rec = this.record(id);
    if (!rec) return false;
    // An edit of content invalidates a previous verification (approval and
    // verification are separate actions).
    let nextRecord: IntelligenceRecord = { ...rec, ...patch, last_updated: new Date().toISOString() };
    if (patch.verification === undefined && prevVerificationInvalidated(rec, patch)) {
      nextRecord.verification = { status: 'unverified' };
    }
    const res = validateRecord(nextRecord, { sourceIds: new Set(this.data.sources.map((s) => s.source_id)), locationIds: this.locationIdSet() });
    if (!res.ok) return false;
    const next: AppData = {
      version: SCHEMA_VERSION,
      schema_version: SCHEMA_VERSION,
      records: this.data.records.map((r) => (r.record_id === id ? nextRecord : r)),
      sources: this.data.sources,
      customLocations: this.data.customLocations,
      savedAt: new Date().toISOString(),
    };
    if (!this.commit(next)) return false;
    if (description) {
      this.pushUndo({ type: 'record-edit', description, record: rec });
    }
    return true;
  }

  setStatus(id: string, status: RecordStatus, description?: string): boolean {
    const rec = this.record(id);
    if (!rec || rec.status === status) return false;
    const next: AppData = {
      version: SCHEMA_VERSION,
      schema_version: SCHEMA_VERSION,
      records: this.data.records.map((r) => (r.record_id === id ? { ...r, status } : r)),
      sources: this.data.sources,
      customLocations: this.data.customLocations,
      savedAt: new Date().toISOString(),
    };
    if (!this.commit(next)) return false;
    if (description) {
      this.pushUndo({
        type: status === 'archived' ? 'record-archive' : 'record-reject',
        description,
        record: { ...rec, status: rec.status },
        previousStatus: rec.status,
      });
    }
    return true;
  }

  /** Remove a record from the globe view by archiving it (never hard-delete evidence). */
  removeRecord(id: string, description?: string): boolean {
    const rec = this.record(id);
    if (!rec) return false;
    if (!this.updateRecord(id, { status: 'archived' })) return false;
    if (description) {
      this.pushUndo({
        type: 'record-remove',
        description: description || `Removed "${rec.subject}"`,
        record: rec,
        previousStatus: rec.status,
      });
    }
    return true;
  }

  /** Resolve a maritime event (marker changes / disappears). */
  resolveEvent(id: string): boolean {
    const rec = this.record(id);
    if (!rec || rec.category !== 'maritime_event') return false;
    const payload = { ...(rec.payload as Record<string, unknown>), event_status: 'resolved' };
    const nextRecord: IntelligenceRecord = { ...rec, payload: payload as typeof rec.payload, status: 'archived' };
    const res = validateRecord(nextRecord, { sourceIds: new Set(this.data.sources.map((s) => s.source_id)), locationIds: this.locationIdSet() });
    if (!res.ok) return false;
    const next: AppData = {
      version: SCHEMA_VERSION,
      schema_version: SCHEMA_VERSION,
      records: this.data.records.map((r) => (r.record_id === id ? nextRecord : r)),
      sources: this.data.sources,
      customLocations: this.data.customLocations,
      savedAt: new Date().toISOString(),
    };
    if (!this.commit(next)) return false;
    this.pushUndo({
      type: 'record-resolve',
      description: `Marked "${rec.subject}" as resolved`,
      record: rec,
      previousStatus: rec.status,
    });
    return true;
  }

  private pushUndo(action: UndoAction) {
    this.undoStack = [action, ...this.undoStack].slice(0, UNDO_LIMIT);
    this.emitUndo();
  }

  popUndo(): UndoAction | null {
    const [action] = this.undoStack;
    if (!action) return null;

    // Validate the restored record before applying; otherwise put the
    // action back (atomic undo).
    const restored = this.validateRestore(action);
    if (!restored) {
      this.undoStack = [action, ...this.undoStack.slice(1)];
      return null;
    }
    this.undoStack = this.undoStack.slice(1);

    const records = this.data.records.map((r) => (r.record_id === restored.record_id ? restored : r));
    let next: AppData;
    if (records.length === this.data.records.length) {
      next = { ...this.data, version: SCHEMA_VERSION, schema_version: SCHEMA_VERSION, records, savedAt: new Date().toISOString() };
    } else {
      next = { ...this.data, version: SCHEMA_VERSION, schema_version: SCHEMA_VERSION, records: [...records, restored], customLocations: this.data.customLocations, savedAt: new Date().toISOString() };
    }
    if (!this.commit(next)) {
      this.undoStack = [action, ...this.undoStack];
      return null;
    }
    this.emitUndo();
    return action;
  }

  clearUndo() {
    this.undoStack = [];
    this.emitUndo();
  }

  private validateRestore(action: UndoAction): IntelligenceRecord | null {
    const rec = action.record;
    if (!rec || typeof rec !== 'object') return null;
    const res = validateRecord(rec, { sourceIds: new Set(this.data.sources.map((s) => s.source_id)), locationIds: this.locationIdSet() });
    return res.ok ? (rec as IntelligenceRecord) : null;
  }

  /* --------------------------- import / export ---------------------------- */

  exportJSON(): string {
    const doc: AppData = { ...this.data, savedAt: new Date().toISOString() };
    return JSON.stringify(doc, null, 2);
  }

  importJSON(raw: string): { ok: boolean; message: string; imported?: number } {
    if (raw.length > MAX_IMPORT_CHARS) {
      return { ok: false, message: 'The file is too large to import (more than 5 MB).' };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ok: false, message: 'The file is not valid JSON.' };
    }
    const mig = migrateAppData(parsed);
    if (!mig.ok || !mig.data) {
      return { ok: false, message: 'The file is not a valid Opsynta Globe export (schema v1 or later required).' };
    }
    const locIds = this.locationIdSetOf(mig.data.customLocations);
    const val = validateAppData(mig.data, locIds);
    if (!val.ok) {
      return {
        ok: false,
        message: `The import was rejected by the schema validator (${val.errors.slice(0, 3).map((e) => e.message).join(' | ')}).`,
      };
    }
    // Merge: existing record ids win (import never overwrites user data).
    const existingIds = new Set(this.data.records.map((r) => r.record_id));
    const newRecords = mig.data.records.filter((r) => !existingIds.has(r.record_id));
    const sources = [...this.data.sources];
    for (const s of mig.data.sources) {
      if (!sources.some((x) => x.source_id === s.source_id)) sources.push(s);
    }
    const customLocations = [...this.data.customLocations];
    for (const l of mig.data.customLocations) {
      if (!customLocations.some((x) => x.id === l.id)) customLocations.push(l);
    }
    const next: AppData = {
      version: SCHEMA_VERSION,
      schema_version: SCHEMA_VERSION,
      records: [...this.data.records, ...newRecords],
      sources,
      customLocations,
      savedAt: new Date().toISOString(),
    };
    if (!this.commit(next)) {
      return { ok: false, message: 'The merged document failed validation - nothing was imported.' };
    }
    return { ok: true, message: `Imported ${newRecords.length} record(s).`, imported: newRecords.length };
  }

  /** Wipe everything (with confirmation handled by the caller). */
  resetAll(): void {
    const next = emptyDoc();
    this.data = next;
    // Do not silently re-seed the bundled tracker after an explicit clear-all.
    this.markAmTrackerSeeded();
    this.clearUndo();
    this.emit();
  }

  /** Re-seed the demo dataset (records that no longer exist are re-added). */
  restoreDemo(): number {
    const demo = createDemoData();
    const existingIds = new Set(this.data.records.map((r) => r.record_id));
    const additions = demo.records.filter((r) => !existingIds.has(r.record_id));
    const sources = [...this.data.sources];
    for (const s of demo.sources) {
      if (!sources.some((x) => x.source_id === s.source_id)) sources.push(s);
    }
    const customLocations = [...this.data.customLocations];
    for (const l of demo.customLocations) {
      if (!customLocations.some((x) => x.id === l.id)) customLocations.push(l);
    }
    const next: AppData = {
      version: SCHEMA_VERSION,
      schema_version: SCHEMA_VERSION,
      records: [...this.data.records, ...additions],
      sources,
      customLocations,
      savedAt: new Date().toISOString(),
    };
    const val = validateAppData(next, this.locationIdSetOf(customLocations));
    if (!val.ok) {
      console.warn('[opsynta] demo dataset failed validation:', val.errors.slice(0, 3).map((e) => `${e.path}: ${e.message}`).join(' | '));
      return 0;
    }
    this.data = next;
    this.emit();
    return additions.length;
  }

  /* ------------------------- verification actions ------------------------- */

  /** Explicit verification. Requires: approved status + all critical
   *  fields present. Approval alone never verifies. */
  verifyRecord(id: string, opts?: { basis?: string; verifiedBy?: string }): { ok: boolean; message?: string } {
    const rec = this.record(id);
    if (!rec) return { ok: false, message: 'Record not found.' };
    if (rec.status !== 'approved') return { ok: false, message: 'Only approved records can be verified.' };
    const missing = missingCriticalFields(rec);
    if (missing.length > 0) {
      return { ok: false, message: `Cannot verify - missing critical fields: ${missing.join(', ')}.` };
    }
    if (getVerificationInfo(rec).status === 'verified') {
      return { ok: true, message: `"${rec.subject}" is already verified.` };
    }
    const prev = rec;
    const verification: VerificationInfo = {
      status: 'verified',
      verified_at: new Date().toISOString(),
      verified_by: opts?.verifiedBy?.trim() || 'local operator',
      basis: opts?.basis?.trim() || 'Manual review of critical fields.',
    };
    const nextRecord = { ...rec, verification };
    const next: AppData = {
      version: SCHEMA_VERSION,
      schema_version: SCHEMA_VERSION,
      records: this.data.records.map((r) => (r.record_id === id ? nextRecord : r)),
      sources: this.data.sources,
      customLocations: this.data.customLocations,
      savedAt: new Date().toISOString(),
    };
    const val = validateAppData(next, this.locationIdSetOf(this.data.customLocations));
    if (!val.ok) return { ok: false, message: 'The record failed validation.' };
    this.data = next;
    this.pushUndo({ type: 'record-verify', description: `Verified "${rec.subject}"`, record: prev });
    this.emit();
    return { ok: true, message: `"${rec.subject}" marked verified.` };
  }

  /** Remove an existing verification (record may become unverified). */
  unverifyRecord(id: string): { ok: boolean; message?: string } {
    const rec = this.record(id);
    if (!rec) return { ok: false, message: 'Record not found.' };
    if (getVerificationInfo(rec).status === 'unverified') return { ok: false, message: `"${rec.subject}" is already unverified.` };
    const prev = rec;
    const nextRecord: IntelligenceRecord = { ...rec, verification: { status: 'unverified' } };
    const next: AppData = {
      version: SCHEMA_VERSION,
      schema_version: SCHEMA_VERSION,
      records: this.data.records.map((r) => (r.record_id === id ? nextRecord : r)),
      sources: this.data.sources,
      customLocations: this.data.customLocations,
      savedAt: new Date().toISOString(),
    };
    if (!this.commit(next)) return { ok: false, message: 'The record failed validation.' };
    this.pushUndo({ type: 'record-verify', description: `Unverified "${rec.subject}"`, record: prev });
    return { ok: true, message: `"${rec.subject}" set back to unverified.` };
  }

  /* ---------------------------- derived views ----------------------------- */

  /** All gazetteer entries including user-approved custom locations. */
  allLocations(): GazetteerEntry[] {
    return [...GAZETTEER, ...this.data.customLocations];
  }

  /** Snapshot of the live intelligence records (for global search). */
  allRecords(): IntelligenceRecord[] {
    return [...this.data.records];
  }

  locationById(id?: string): GazetteerEntry | undefined {
    if (!id) return undefined;
    return this.allLocations().find((l) => l.id === id) ?? GAZETTEER_BY_ID[id];
  }

  private isPublished(r: IntelligenceRecord): boolean {
    return r.status === 'approved';
  }

  /** Destination / info / alert markers rendered on the globe. */
  markerViews(): MarkerView[] {
    const markers: MarkerView[] = [];

    // Active shipment destinations (POD is the primary focus, Section 4)
    const shipmentRecords = this.data.records.filter(
      (r) => r.category === 'shipment' && this.isPublished(r)
    );
    const byPod = new Map<string, IntelligenceRecord[]>();
    for (const r of shipmentRecords) {
      const p = r.payload as any;
      const podLoc = this.locationById(p.pod) ?? (r.geo?.location_id ? this.locationById(r.geo.location_id) : undefined);
      const key = podLoc?.id ?? r.geo?.location_id;
      if (!key) continue; // do not draw markers without verified placement
      const arr = byPod.get(key) ?? [];
      arr.push(r);
      byPod.set(key, arr);
    }
    for (const [locId, recs] of byPod) {
      const loc = this.locationById(locId)!;
      markers.push({
        id: `dest-${locId}`,
        kind: 'destination',
        label: loc.name,
        latitude: loc.latitude,
        longitude: loc.longitude,
        recordIds: recs.map((r) => r.record_id),
        mode: (recs[0].payload as any).mode ?? 'unknown',
        country: loc.country,
      });
    }

    /* Maritime event alerts (active or monitoring) */
    for (const r of this.data.records) {
      if (r.category !== 'maritime_event' || !this.isPublished(r)) continue;
      const ev = r.payload as any;
      if (ev.event_status === 'resolved' || ev.event_status === 'archived') continue;
      const loc = this.locationById(r.geo?.location_id);
      if (!loc && (r.geo?.latitude == null || r.geo?.longitude == null)) continue;
      markers.push({
        id: `alert-${r.record_id}`,
        kind: 'alert',
        label: r.subject,
        latitude: loc?.latitude ?? r.geo!.latitude!,
        longitude: loc?.longitude ?? r.geo!.longitude!,
        recordIds: [r.record_id],
      });
    }

    /* Informational locations (port info, agents, notes pinned to a place).
       Use sets so large datasets do not degrade quadratically. */
    const destIds = new Set(markers.filter((m) => m.kind === 'destination').map((m) => m.id));
    const infoIds = new Set<string>();
    for (const r of this.data.records) {
      if (!['port_info', 'agent_network', 'general_note', 'rates_transit', 'carrier_insight'].includes(r.category)) continue;
      if (!this.isPublished(r) || !r.geo?.location_id) continue;
      const loc = this.locationById(r.geo.location_id);
      if (!loc) continue;
      // Skip if a destination marker already sits at this exact port
      if (destIds.has(`dest-${loc.id}`)) continue;
      if (infoIds.has(`info-${loc.id}`)) {
        const existing = markers.find((m) => m.id === `info-${loc.id}`);
        if (existing) existing.recordIds.push(r.record_id);
        continue;
      }
      infoIds.add(`info-${loc.id}`);
      markers.push({
        id: `info-${loc.id}`,
        kind: 'info',
        label: loc.name,
        latitude: loc.latitude,
        longitude: loc.longitude,
        recordIds: [r.record_id],
        country: loc.country,
      });
    }

    return markers;
  }

  /** Route arcs POL → POD for approved sea/air shipments (Section 3C). */
  routeViews(): RouteView[] {
    const routes: RouteView[] = [];
    for (const r of this.data.records) {
      if (r.category !== 'shipment' || !this.isPublished(r)) continue;
      const p = r.payload as any;
      const polLoc = this.locationById(p.pol);
      const podLoc = this.locationById(p.pod);
      // No route if either endpoint is missing or uncertain (Section 3C)
      if (!polLoc || !podLoc) continue;
      routes.push({
        id: `route-${r.record_id}`,
        label: `${polLoc.name} → ${podLoc.name}`,
        startLat: polLoc.latitude,
        startLng: polLoc.longitude,
        endLat: podLoc.latitude,
        endLng: podLoc.longitude,
        mode: p.mode === 'air' ? 'air' : 'sea',
        recordId: r.record_id,
      });
    }
    return routes;
  }

  /** Shipments arriving at a destination port (popup content, Section 4). */
  portShipments(locationId: string): ShipmentPopupItem[] {
    const out: ShipmentPopupItem[] = [];
    for (const r of this.data.records) {
      if (r.category !== 'shipment' || !this.isPublished(r)) continue;
      const p = r.payload as any;
      const loc = this.locationById(p.pod);
      if (loc?.id !== locationId) continue;
      const polLoc = this.locationById(p.pol);
      out.push({
        recordId: r.record_id,
        isDemo: r.isDemo,
        commodity: p.commodity || 'Commodity not stated',
        mode: p.mode || 'unknown',
        pol: p.pol,
        polLabel: polLoc?.name,
        shippingLine: p.shipping_line,
        equipment: p.quantity && p.equipment_type ? `${p.quantity} × ${p.equipment_type}` : p.equipment_type || (p.weight ? p.weight : undefined),
        weight: p.weight,
        status: p.status || 'Status not stated',
        eta: p.eta,
        confidence: r.confidence,
        sourceLabel: this.sourceLabel(r),
      });
    }
    return out;
  }

  /** Country-level intelligence items (popup content, Section 5). */
  countryIntel(countryCode: string): CountryIntelItem[] {
    const items: CountryIntelItem[] = [];
    for (const r of this.data.records) {
      if (!this.isPublished(r)) continue;
      if (r.country_code !== countryCode) continue;
      if (!['country_intel', 'rates_transit', 'carrier_insight', 'agent_network'].includes(r.category)) continue;
      const p = r.payload as any;
      items.push({
        recordId: r.record_id,
        isDemo: r.isDemo,
        category: r.category,
        subject: r.subject,
        preferredCarriers: p.preferred_carriers,
        freightInsights: p.freight_insights,
        transitInsights: p.transit_time_insights,
        agentsCount: p.registered_agents,
        notes: p.logistics_notes || p.note || (r.category === 'rates_transit' || r.category === 'carrier_insight' ? undefined : p.note),
        carrier: p.carrier || p.company,
        rate: p.rate,
        transitTime: p.transit_time,
        route: p.route,
        confidence: r.confidence,
        sourceLabel: this.sourceLabel(r),
        scopeNote: r.extraction_note,
      });
    }
    return items;
  }

  /** All non-resolved maritime events (popup content, Section 6). */
  events(): EventPopupData[] {
    const out: EventPopupData[] = [];
    for (const r of this.data.records) {
      if (r.category !== 'maritime_event' || !this.isPublished(r)) continue;
      const ev = r.payload as any;
      out.push({
        recordId: r.record_id,
        isDemo: r.isDemo,
        title: r.subject,
        eventType: ev.event_type || 'Maritime event',
        description: ev.description || '',
        affectedArea: ev.affected_area || 'Area not stated',
        eventDate: ev.event_date,
        publicationDate: r.publication_date,
        sourceLabel: this.sourceLabel(r),
        lastUpdated: r.last_updated,
        status: ev.event_status || 'monitoring',
        confidence: r.confidence,
      });
    }
    return out;
  }

  /* ------------------------------ KPIs ------------------------------------ */

  kpis(): { shipments: number; destinations: number; countries: number; alerts: number } {
    const approved = this.data.records.filter((r) => this.isPublished(r));
    const shipments = approved.filter((r) => r.category === 'shipment').length;
    const destinations = new Set(
      approved
        .filter((r) => r.category === 'shipment')
        .map((r) => (r.payload as any).pod)
        .filter(Boolean)
    ).size;
    const countries = new Set(approved.filter((r) => r.category === 'country_intel').map((r) => r.country_code)).size;
    const alerts = approved.filter(
      (r) => r.category === 'maritime_event' && ['active', 'monitoring'].includes((r.payload as any).event_status)
    ).length;
    return { shipments, destinations, countries, alerts };
  }
}

function getVerificationInfo(record: IntelligenceRecord): { status: 'unverified' | 'verified' | 'disputed' } {
  return record.verification?.status === 'verified' || record.verification?.status === 'disputed'
    ? record.verification
    : { status: 'unverified' };
}

function prevVerificationInvalidated(rec: IntelligenceRecord, patch: Partial<IntelligenceRecord>): boolean {
  if (!rec.verification || (rec.verification.status !== 'verified' && rec.verification.status !== 'disputed')) return false;
  const contentKeys = ['category', 'subject', 'country_code', 'related_location', 'related_company', 'payload', 'geo', 'publication_date', 'source_id', 'confidence'];
  return contentKeys.some((k) => k in patch);
}

/** Singleton store shared by the whole app. */
export const store = new OpsyntaStore();
