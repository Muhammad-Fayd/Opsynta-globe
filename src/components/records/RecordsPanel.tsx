/**
 * RecordsPanel — the review & correction interface (Section 11A).
 *
 * Every record (approved, pending, needs-location, rejected, archived) can be:
 *  - expanded to show its source, extraction note and payload
 *  - edited inline (title, category, fields, location)
 *  - archived / removed (with undo — nothing is hard-deleted)
 *  - resolved (maritime events)
 * Also hosts the demo-data restore and data reset utilities.
 */

import { useEffect, useMemo, useState } from 'react';
import type { IntelligenceRecord, RecordStatus } from '../../types';
import { CATEGORY_LABEL, RATE_PROVIDER_LABEL, STATUS_LABEL, VERIFICATION_LABEL } from '../../types';
import { missingCriticalFields } from '../../services/validation';
import { store } from '../../services/store';
import { useAppData } from '../../hooks/useStore';
import { useT } from '../../hooks/useLang';
import { sound } from '../../audio/sound';
import { findGazetteer } from '../../data/gazetteer';

type Filter = RecordStatus | 'all' | 'demo';

const FILTER_KEYS: { key: Filter; label: import('../../i18n').UiKey }[] = [
  { key: 'all', label: 'filterAll' },
  { key: 'approved', label: 'filterApproved' },
  { key: 'pending', label: 'filterPending' },
  { key: 'needs_location', label: 'filterNeedsLocation' },
  { key: 'needs_info', label: 'filterNeedsInfo' },
  { key: 'archived', label: 'filterArchived' },
  { key: 'rejected', label: 'filterRejected' },
  { key: 'demo', label: 'filterDemo' },
];

export function RecordsPanel({
  open,
  onClose,
  focusRecordId,
  initialFilter,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  focusRecordId?: string;
  initialFilter?: Filter;
  onNotify: (msg: string, kind?: 'ok' | 'warn' | 'err') => void;
}) {
  const t = useT();
  const data = useAppData();
  const [filter, setFilter] = useState<Filter>(initialFilter ?? 'all');
  const [expanded, setExpanded] = useState<Set<string>>(new Set(focusRecordId ? [focusRecordId] : []));
  const [editingId, setEditingId] = useState<string | null>(null);

  /* sync external navigation intents (command bar / header) into panel state */
  useEffect(() => {
    if (initialFilter) setFilter(initialFilter);
  }, [initialFilter]);
  useEffect(() => {
    if (focusRecordId) setExpanded(new Set([focusRecordId]));
  }, [focusRecordId]);

  const records = useMemo(() => {
    let list = [...store.records];
    if (filter === 'demo') list = list.filter((r) => r.isDemo);
    else if (filter !== 'all') list = list.filter((r) => r.status === filter);
    return list.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }, [data, filter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: store.records.length };
    for (const r of store.records) {
      c[r.status] = (c[r.status] ?? 0) + 1;
      if (r.isDemo) c.demo = (c.demo ?? 0) + 1;
    }
    return c;
  }, [data]);

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  return (
    <div className={`records-rail ${open ? 'open' : ''}`}>
      <div className="records-head">
        <div className="records-head-top">
          <h2>{t('recordsTitle')}</h2>
          <button className="close-x" onClick={onClose} aria-label={t('closeRecords')}>
            ×
          </button>
        </div>
        <div className="records-head-actions">
          <button
            className="btn"
            onClick={() => {
              const n = store.restoreDemo();
              onNotify(n > 0 ? `${n} demo record(s) restored.` : 'Demo records already present.', 'ok');
            }}
          >
            {t('restoreDemo')}
          </button>
          <button
            className="btn btn-reject"
            onClick={() => {
              if (!window.confirm('Remove ALL records (including demo) from this browser? Export your data first if you need it.')) return;
              store.resetAll();
              onNotify('All records cleared. Use RESTORE DEMO to re-seed the demo dataset.', 'ok');
            }}
          >
            {t('clearAll')}
          </button>
        </div>
      </div>

      <div className="records-filters">
        {FILTER_KEYS.map((f) => (
          <button key={f.key} className={`filter-chip ${filter === f.key ? 'active' : ''}`} onClick={() => setFilter(f.key)}>
            {t(f.label)}
            <span className="n">{counts[f.key] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="records-list">
        {records.length === 0 && (
          <div style={{ color: 'rgba(139,146,165,.8)', fontSize: 12.5, padding: '20px 6px', textAlign: 'center' }}>
            No records in this view.
          </div>
        )}
        {records.map((r) => (
          <RecordCard
            key={r.record_id}
            record={r}
            expanded={expanded.has(r.record_id)}
            editing={editingId === r.record_id}
            onToggle={() => toggle(r.record_id)}
            onEdit={() => setEditingId(editingId === r.record_id ? null : r.record_id)}
            onNotify={onNotify}
          />
        ))}
      </div>

      <div className="records-foot">
        <span style={{ fontSize: 10.5, color: 'rgba(139,146,165,.75)' }}>
          Removals archive the record — sources stay preserved for traceability. Every change can be undone from the toast.
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function RecordCard({
  record,
  expanded,
  editing,
  onToggle,
  onEdit,
  onNotify,
}: {
  record: IntelligenceRecord;
  expanded: boolean;
  editing: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onNotify: (msg: string, kind?: 'ok' | 'warn' | 'err') => void;
}) {
  const r = record;
  const p: any = r.payload;
  const source = store.sourceLabel(r);
  const loc = r.geo?.location_id ? store.locationById(r.geo.location_id) : undefined;

  const patch = (upd: Partial<IntelligenceRecord>) => store.updateRecord(r.record_id, upd, `Edited "${r.subject}"`);

  return (
    <div className={`record-card ${expanded ? 'expanded' : ''}`}>
      <div className="record-row1" onClick={onToggle}>
        <span className={`status-badge st-${r.status}`}>{STATUS_LABEL[r.status]}</span>
        <h4>{r.subject}</h4>
        {r.isDemo && <span className="chip chip-demo">DEMO</span>}
      </div>
      <div className="record-meta">
        <span>{CATEGORY_LABEL[r.category]}</span>
        <span>{r.confidence}</span>
        <span>{VERIFICATION_LABEL[(r.verification ?? { status: 'unverified' }).status]}</span>
        {loc && <span>@ {loc.name}</span>}
        {r.country_code && <span>{r.country_code}</span>}
      </div>

      {expanded && (
        <div className="record-detail">
          <ul className="kv-list">
            {r.related_company && (
              <li>
                <span>Customer / Company</span>
                <b>{r.related_company}</b>
              </li>
            )}
            {p.commodity && (
              <li>
                <span>Commodity</span>
                <b>{p.commodity}</b>
              </li>
            )}
            {p.mode && (
              <li>
                <span>Mode</span>
                <b>{p.mode}</b>
              </li>
            )}
            {p.pol && (
              <li>
                <span>POL</span>
                <b>{store.locationById(p.pol)?.name ?? p.pol}</b>
              </li>
            )}
            {p.pod && (
              <li>
                <span>POD</span>
                <b>{store.locationById(p.pod)?.name ?? p.pod}</b>
              </li>
            )}
            {p.shipping_line && (
              <li>
                <span>Carrier</span>
                <b>{p.shipping_line}</b>
              </li>
            )}
            {p.equipment_type && (
              <li>
                <span>Equipment</span>
                <b>
                  {p.quantity ? `${p.quantity} × ` : ''}
                  {p.equipment_type}
                </b>
              </li>
            )}
            {p.weight && (
              <li>
                <span>Weight</span>
                <b>{p.weight}</b>
              </li>
            )}
            {p.incoterm && (
              <li>
                <span>Incoterm</span>
                <b>{p.incoterm}</b>
              </li>
            )}
            {p.status && (
              <li>
                <span>Status</span>
                <b>{p.status}</b>
              </li>
            )}
            {p.eta && (
              <li>
                <span>ETA</span>
                <b>{p.eta}</b>
              </li>
            )}
            {p.event_type && (
              <li>
                <span>Event type</span>
                <b>{p.event_type}</b>
              </li>
            )}
            {p.affected_area && (
              <li>
                <span>Affected area</span>
                <b>{p.affected_area}</b>
              </li>
            )}
            {p.event_status && (
              <li>
                <span>Event status</span>
                <b>{p.event_status}</b>
              </li>
            )}
            {p.rate && (
              <li>
                <span>Rate</span>
                <b>{p.rate}</b>
              </li>
            )}
            {p.transit_time && (
              <li>
                <span>Transit</span>
                <b>{p.transit_time}</b>
              </li>
            )}
            {p.route && (
              <li>
                <span>Route</span>
                <b>{p.route}</b>
              </li>
            )}
            {p.carrier && (
              <li>
                <span>Carrier</span>
                <b>{p.carrier}</b>
              </li>
            )}
            {p.provider_type && (
              <li>
                <span>Provider type</span>
                <b>{RATE_PROVIDER_LABEL[p.provider_type as keyof typeof RATE_PROVIDER_LABEL] ?? p.provider_type}</b>
              </li>
            )}
            {p.company && (
              <li>
                <span>Company</span>
                <b>{p.company}</b>
              </li>
            )}
            {p.contact && (
              <li>
                <span>Contact</span>
                <b>{p.contact}</b>
              </li>
            )}
            {p.location && (
              <li>
                <span>Location</span>
                <b>{p.location}</b>
              </li>
            )}
            {p.scope_note && (
              <li className="kv-wide">
                <span>Scope note</span>
                <b>{p.scope_note}</b>
              </li>
            )}
            {p.logistics_notes && (
              <li className="kv-wide">
                <span>Logistics notes</span>
                <b>{p.logistics_notes}</b>
              </li>
            )}
            {p.note && (
              <li className="kv-wide">
                <span>Note</span>
                <b>{p.note}</b>
              </li>
            )}
            {p.description && (
              <li className="kv-wide">
                <span>Description</span>
                <b>{p.description}</b>
              </li>
            )}
            <li>
              <span>Source</span>
              <b className="muted">{source}</b>
            </li>
            {r.publication_date && (
              <li>
                <span>Published</span>
                <b>{r.publication_date}</b>
              </li>
            )}
          </ul>

          {r.extraction_note && <p className="scope-note">{r.extraction_note}</p>}

          {missingCriticalFields(r).length > 0 && (
            <p className="scope-note">
              Critical fields not yet provided: {missingCriticalFields(r).join(', ')}
            </p>
          )}

          {editing && <RecordEditor record={r} onPatch={patch} />}

          <div className="record-actions">
            <button
              className="btn btn-edit"
              onClick={() => {
                sound.play('ui');
                onEdit();
              }}
            >
              {editing ? 'CLOSE EDIT' : 'EDIT'}
            </button>

            {r.status !== 'approved' && (
              <button
                className="btn btn-approve"
                onClick={() => {
                  store.setStatus(r.record_id, 'approved', `Approved "${r.subject}"`);
                  sound.play('publish');
                  onNotify(`"${r.subject}" approved and published.`, 'ok');
                }}
              >
                APPROVE
              </button>
            )}
            {r.status === 'approved' && (
              <button
                className="btn"
                onClick={() => {
                  store.setStatus(r.record_id, 'archived', `Unpublished "${r.subject}"`);
                  onNotify(`"${r.subject}" unpublished (archived). You can undo this.`, 'ok');
                }}
              >
                UNPUBLISH
              </button>
            )}
            {r.status === 'approved' && (r.verification?.status ?? 'unverified') !== 'verified' && (
              <button
                className="btn btn-approve"
                onClick={() => {
                  const res = store.verifyRecord(r.record_id);
                  onNotify(res.ok ? (res.message ?? 'Verified.') : (res.message ?? 'Cannot verify — check critical fields.'), res.ok ? 'ok' : 'err');
                }}
              >
                VERIFY
              </button>
            )}
            {r.status === 'approved' && (r.verification?.status === 'verified' || r.verification?.status === 'disputed') && (
              <button
                className="btn"
                onClick={() => {
                  const res = store.unverifyRecord(r.record_id);
                  onNotify(res.ok ? (res.message ?? 'Unverified.') : (res.message ?? 'Already unverified.'), res.ok ? 'ok' : 'err');
                }}
              >
                UNVERIFY
              </button>
            )}
            {r.category === 'maritime_event' && r.status === 'approved' && (
              <button
                className="btn"
                onClick={() => {
                  store.resolveEvent(r.record_id);
                  onNotify(`"${r.subject}" marked as resolved — marker removed from the globe. You can undo this.`, 'ok');
                }}
              >
                MARK RESOLVED
              </button>
            )}
            <button
              className="btn btn-reject"
              onClick={() => {
                store.setStatus(r.record_id, 'rejected', `Rejected "${r.subject}"`);
                onNotify(`"${r.subject}" rejected. You can undo this.`, 'ok');
              }}
            >
              REJECT
            </button>
            <button
              className="btn btn-reject"
              onClick={() => {
                store.removeRecord(r.record_id, `Removed "${r.subject}"`);
                onNotify(`"${r.subject}" removed from the globe — sources preserved. You can undo this.`, 'ok');
              }}
            >
              REMOVE
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function RecordEditor({ record, onPatch }: { record: IntelligenceRecord; onPatch: (patch: Partial<IntelligenceRecord>) => void }) {
  const p: any = record.payload;
  const [locQuery, setLocQuery] = useState('');

  const setPayload = (patch: Record<string, unknown>) => onPatch({ payload: { ...p, ...patch } });

  const applyLocation = (name: string) => {
    const hits = findGazetteer(name);
    if (hits.length > 0) {
      const hit = hits[0];
      onPatch({
        geo: { ...record.geo, location_id: hit.id, country_code: hit.country, latitude: hit.latitude, longitude: hit.longitude, ambiguous: false },
        country_code: hit.country ?? record.country_code,
      });
    }
  };

  return (
    <div className="edit-fields" style={{ paddingTop: 0 }}>
      <div className="field wide">
        <label>Subject</label>
        <input defaultValue={record.subject} onBlur={(e) => e.target.value !== record.subject && onPatch({ subject: e.target.value })} />
      </div>
      <div className="field">
        <label>Category</label>
        <select value={record.category} onChange={(e) => onPatch({ category: e.target.value as any })}>
          {(Object.keys(CATEGORY_LABEL) as (keyof typeof CATEGORY_LABEL)[]).map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABEL[c]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label>Location</label>
        <input
          list="gazetteer-datalist-records"
          defaultValue={record.geo?.location_id ? store.locationById(record.geo.location_id)?.name ?? '' : ''}
          value={locQuery || undefined}
          onChange={(e) => {
            setLocQuery(e.target.value);
            applyLocation(e.target.value);
          }}
          placeholder="Type a port / strait name"
        />
        <datalist id="gazetteer-datalist-records">
          {store.allLocations().map((l) => (
            <option key={l.id} value={l.name} />
          ))}
        </datalist>
      </div>

      {record.category === 'shipment' && (
        <>
          <div className="field">
            <label>Commodity</label>
            <input defaultValue={p.commodity ?? ''} onBlur={(e) => setPayload({ commodity: e.target.value || undefined })} />
          </div>
          <div className="field">
            <label>Shipping line</label>
            <input defaultValue={p.shipping_line ?? ''} onBlur={(e) => setPayload({ shipping_line: e.target.value || undefined })} />
          </div>
          <div className="field">
            <label>Incoterm</label>
            <input defaultValue={p.incoterm ?? ''} placeholder="e.g. FOB, CPT" onBlur={(e) => setPayload({ incoterm: e.target.value || undefined })} />
          </div>
          <div className="field">
            <label>ETA</label>
            <input defaultValue={p.eta ?? ''} placeholder="YYYY-MM-DD" onBlur={(e) => setPayload({ eta: e.target.value || undefined })} />
          </div>
          <div className="field">
            <label>Status</label>
            <input defaultValue={p.status ?? ''} onBlur={(e) => setPayload({ status: e.target.value || undefined })} />
          </div>
          <div className="field">
            <label>POL (origin port)</label>
            <input list="gazetteer-datalist-records" defaultValue={p.pol ?? ''} onChange={(e) => applyLocation(e.target.value)} placeholder="Origin port" />
          </div>
          <div className="field">
            <label>POD (destination port)</label>
            <input list="gazetteer-datalist-records" defaultValue={p.pod ?? ''} onChange={(e) => applyLocation(e.target.value)} placeholder="Destination port" />
          </div>
        </>
      )}

      {record.category === 'country_intel' && (
        <div className="field wide">
          <label>Logistics notes</label>
          <textarea rows={2} defaultValue={p.logistics_notes ?? ''} onBlur={(e) => setPayload({ logistics_notes: e.target.value || undefined })} />
        </div>
      )}

      {record.category === 'maritime_event' && (
        <>
          <div className="field">
            <label>Event status</label>
            <select value={p.event_status ?? 'monitoring'} onChange={(e) => setPayload({ event_status: e.target.value })}>
              {['monitoring', 'active', 'resolved'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="field wide">
            <label>Description</label>
            <textarea rows={2} defaultValue={p.description ?? ''} onBlur={(e) => setPayload({ description: e.target.value || undefined })} />
          </div>
        </>
      )}
    </div>
  );
}
