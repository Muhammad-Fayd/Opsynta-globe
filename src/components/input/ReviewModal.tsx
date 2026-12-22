/**
 * ReviewModal — the human review stage (Section 10).
 *
 * For every submitted source this shows:
 *  - the original input / source reference
 *  - the extracted information and assigned category
 *  - the detected country / port / location (+ candidate picker when ambiguous)
 *  - relevant dates (event date vs publication date)
 *  - the proposed globe action
 *  - missing or uncertain fields
 *  - confidence / verification status
 *
 * Actions: APPROVE (publish), EDIT (correct then approve), REJECT (discard).
 * Records with unresolved geography can still be approved into the
 * "Needs Location Review" state — they will NOT appear on the globe until a
 * location is chosen.
 */

import { useMemo, useState } from 'react';
import type { IntelligenceRecord, IntelCategory, GazetteerEntry } from '../../types';
import { CATEGORY_LABEL, RATE_PROVIDER_LABEL, RATE_PROVIDER_TYPES, VERIFICATION_LABEL } from '../../types';
import { missingCriticalFields } from '../../services/validation';
import { store } from '../../services/store';
import { findGazetteer } from '../../data/gazetteer';
import { sound } from '../../audio/sound';

export function ReviewModal({
  sourceText,
  sourceLabel,
  candidates,
  engine,
  model,
  onFinish,
  onClose,
}: {
  sourceText: string;
  sourceLabel: string;
  candidates: IntelligenceRecord[];
  /** Which extractor produced the candidates: LLM model or rule-based fallback. */
  engine?: 'llm' | 'rules';
  model?: string;
  onFinish: (kept: IntelligenceRecord[]) => void;
  onClose: () => void;
}) {
  const [records, setRecords] = useState<IntelligenceRecord[]>(candidates.map((c) => ({ ...c })));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [rejected, setRejected] = useState<Set<string>>(new Set());

  const gazetteerOptions = useMemo(
    () => store.allLocations().map((l) => ({ id: l.id, name: l.name, entry: l })),
    []
  );

  const approve = (record: IntelligenceRecord) => {
    sound.play('publish');
    setRejected((prev) => {
      const n = new Set(prev);
      n.delete(record.record_id);
      return n;
    });
    setRecords((prev) =>
      prev.map((r) => (r.record_id === record.record_id ? { ...record, status: record.geo?.ambiguous ? 'needs_location' : 'approved' } : r))
    );
    setEditingId(null);
  };

  const reject = (record: IntelligenceRecord) => {
    sound.play('ui');
    setRejected((prev) => new Set(prev).add(record.record_id));
  };

  const finalize = () => {
    onFinish(records.filter((r) => !rejected.has(r.record_id)));
  };

  const pendingCount = records.filter((r) => r.status === 'pending' || r.status === 'needs_location').length;
  const approvedCount = records.filter((r) => r.status === 'approved' || r.status === 'needs_location').length;

  return (
    <div className="modal-veil">
      <div className="modal">
        <div className="modal-head">
          <div>
            <h2>Review extracted intelligence</h2>
            <div className="sub">
              {approvedCount} of {records.length} ready · {pendingCount} awaiting your decision · nothing appears on the globe until approved
            </div>
          </div>
          <button className="close-x" onClick={onClose} title="Close (discards this submission)">
            ×
          </button>
        </div>

        <div className="modal-body">
          <div className="review-source">
            <div className="review-source-head">
              <div>
                <b>Source:</b> {sourceLabel}
              </div>
              {engine && (
                <span
                  className={`engine-chip ${engine === 'llm' ? 'engine-llm' : 'engine-rules'}`}
                  title={
                    engine === 'llm'
                      ? `Extracted by the AI model${model ? ` (${model})` : ''} — every field is still validated against the gazetteer and needs your approval.`
                      : 'Extracted by the built-in rule engine (no AI model configured or the model call failed).'
                  }
                >
                  {engine === 'llm' ? `AI EXTRACTION${model ? ` · ${model}` : ''}` : 'RULE-BASED EXTRACTION'}
                </span>
              )}
            </div>
            <div className="source-snippet">{sourceText.slice(0, 600) || '(no text captured)'}</div>
          </div>

          <div className="review-grid">
            {records.map((r) => (
              <CandidateCard
                key={r.record_id}
                record={r}
                gazetteerOptions={gazetteerOptions}
                rejected={rejected.has(r.record_id)}
                editing={editingId === r.record_id}
                onApprove={() => approve(r)}
                onReject={() => reject(r)}
                onEdit={() => setEditingId(editingId === r.record_id ? null : r.record_id)}
                onChange={(patch) => setRecords((prev) => prev.map((x) => (x.record_id === r.record_id ? { ...x, ...patch } : x)))}
              />
            ))}
          </div>
        </div>

        <div className="modal-foot">
          <span style={{ fontSize: 11.5, color: 'rgba(139,146,165,.85)', marginRight: 'auto' }}>
            Approved records go live immediately. Needs-Location records stay hidden until you pin them in the Records panel.
          </span>
          <button className="btn btn-primary" onClick={finalize}>
            FINISH — PUBLISH APPROVED ({records.filter((r) => !rejected.has(r.record_id) && (r.status === 'approved' || r.status === 'needs_location')).length})
          </button>
          <button className="btn btn-reject" onClick={onClose}>
            DISCARD ALL
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function CandidateCard({
  record,
  gazetteerOptions,
  rejected,
  editing,
  onApprove,
  onReject,
  onEdit,
  onChange,
}: {
  record: IntelligenceRecord;
  gazetteerOptions: { id: string; name: string; entry: GazetteerEntry }[];
  rejected: boolean;
  editing: boolean;
  onApprove: () => void;
  onReject: () => void;
  onEdit: () => void;
  onChange: (patch: Partial<IntelligenceRecord>) => void;
}) {
  const geo = record.geo ?? {};
  const locName = geo.location_id ? gazetteerOptions.find((g) => g.id === geo.location_id)?.name : undefined;

  const setLocation = (idOrName: string) => {
    const found = findGazetteer(idOrName);
    const hit = found[0] ?? gazetteerOptions.find((g) => g.id === idOrName)?.entry;
    if (hit) {
      onChange({
        geo: { ...geo, location_id: hit.id, country_code: hit.country, latitude: hit.latitude, longitude: hit.longitude, ambiguous: false, candidates: undefined },
        country_code: hit.country ?? record.country_code,
        related_location: hit.id,
      });
    }
  };

  return (
    <div className={`review-card ${rejected ? 'rejected' : ''}`} style={rejected ? { opacity: 0.45 } : undefined}>
      <div className="review-card-head">
        <h4>{record.subject}</h4>
        <span className="status-badge st-pending">{CATEGORY_LABEL[record.category]}</span>
        {record.isDemo && <span className="chip chip-demo">DEMO</span>}
      </div>

      <div className="review-card-body">
        <ul className="kv-list">
          <li>
            <span>Location</span>
            <b>
              {locName ?? (geo.country_code ? `Country: ${geo.country_code}` : 'Not resolved')}
              {geo.ambiguous && <span style={{ color: '#93DC73' }}> — needs review</span>}
            </b>
          </li>
          {geo.ambiguous && geo.candidates && geo.candidates.length > 0 && (
            <li className="kv-wide">
              <span>Pick intended location</span>
              <select
                defaultValue=""
                onChange={(e) => e.target.value && setLocation(e.target.value)}
                style={{
                  background: 'rgba(15,19,30,.92)',
                  border: '1px solid #2A2F3D',
                  borderRadius: 7,
                  padding: '6px 10px',
                  fontSize: 12.5,
                  color: '#fff',
                }}
              >
                <option value="">— choose —</option>
                {geo.candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.latitude.toFixed(1)}, {c.longitude.toFixed(1)})
                  </option>
                ))}
              </select>
            </li>
          )}
          <li>
            <span>Confidence</span>
            <b className="muted">{record.confidence}</b>
          </li>
          {(record as any).payload?.event_date && (
            <li>
              <span>Event date</span>
              <b>{(record as any).payload.event_date}</b>
            </li>
          )}
          {record.publication_date && (
            <li>
              <span>Publication date</span>
              <b>{record.publication_date}</b>
            </li>
          )}
        </ul>

        <p className="scope-note">{record.extraction_note}</p>
        {record.missing_fields && record.missing_fields.length > 0 && (
          <p className="src-note">Missing / uncertain: {record.missing_fields.join(', ')}</p>
        )}
        <p className="src-note">Verification: {VERIFICATION_LABEL[(record.verification ?? { status: 'unverified' }).status]}</p>
        {missingCriticalFields(record).length > 0 && (
          <p className="src-note">Critical fields not yet provided: {missingCriticalFields(record).join(', ')}</p>
        )}

        {editing && (
          <EditForm record={record} gazetteerOptions={gazetteerOptions} onChange={onChange} onSetLocation={setLocation} />
        )}
      </div>

      <div className="review-actions">
        <button className="btn btn-approve" onClick={onApprove} disabled={rejected}>
          {geo.ambiguous ? 'APPROVE — NEEDS LOCATION' : 'APPROVE'}
        </button>
        <button className="btn btn-edit" onClick={onEdit}>
          {editing ? 'CLOSE EDIT' : 'EDIT'}
        </button>
        <button className="btn btn-reject" onClick={onReject}>
          {rejected ? 'REJECTED' : 'REJECT'}
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function EditForm({
  record,
  gazetteerOptions,
  onChange,
  onSetLocation,
}: {
  record: IntelligenceRecord;
  gazetteerOptions: { id: string; name: string }[];
  onChange: (patch: Partial<IntelligenceRecord>) => void;
  onSetLocation: (idOrName: string) => void;
}) {
  const p: any = record.payload;
  const setPayload = (patch: Record<string, unknown>) => onChange({ payload: { ...p, ...patch } });

  return (
    <div className="edit-fields">
      <div className="field wide">
        <label>Subject / title</label>
        <input value={record.subject} onChange={(e) => onChange({ subject: e.target.value })} />
      </div>

      <div className="field">
        <label>Category</label>
        <select value={record.category} onChange={(e) => onChange({ category: e.target.value as IntelCategory })}>
          {(Object.keys(CATEGORY_LABEL) as IntelCategory[]).map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABEL[c]}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label>Location (gazetteer)</label>
        <input
          list="gazetteer-datalist"
          placeholder="Type a port / strait / hub name"
          defaultValue={record.geo?.location_id ? gazetteerOptions.find((g) => g.id === record.geo!.location_id)?.name : ''}
          onChange={(e) => e.target.value && onSetLocation(e.target.value)}
        />
        <datalist id="gazetteer-datalist">
          {gazetteerOptions.map((g) => (
            <option key={g.id} value={g.name} />
          ))}
        </datalist>
      </div>

      {(record.category === 'shipment') && (
        <>
          <div className="field">
            <label>Commodity</label>
            <input value={p.commodity ?? ''} onChange={(e) => setPayload({ commodity: e.target.value || undefined })} />
          </div>
          <div className="field">
            <label>Mode</label>
            <select value={p.mode ?? 'unknown'} onChange={(e) => setPayload({ mode: e.target.value })}>
              {['sea', 'air', 'land', 'unknown'].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>POL (id)</label>
            <input value={p.pol ?? ''} onChange={(e) => setPayload({ pol: e.target.value || undefined })} placeholder="e.g. EGPSD" />
          </div>
          <div className="field">
            <label>POD (id)</label>
            <input value={p.pod ?? ''} onChange={(e) => setPayload({ pod: e.target.value || undefined })} placeholder="e.g. CAMTR" />
          </div>
          <div className="field">
            <label>Shipping line / airline</label>
            <input value={p.shipping_line ?? ''} onChange={(e) => setPayload({ shipping_line: e.target.value || undefined })} />
          </div>
          <div className="field">
            <label>Equipment</label>
            <input value={p.equipment_type ?? ''} onChange={(e) => setPayload({ equipment_type: e.target.value || undefined })} />
          </div>
          <div className="field">
            <label>Quantity</label>
            <input type="number" value={p.quantity ?? ''} onChange={(e) => setPayload({ quantity: +e.target.value || undefined })} />
          </div>
          <div className="field">
            <label>ETA</label>
            <input value={p.eta ?? ''} onChange={(e) => setPayload({ eta: e.target.value || undefined })} placeholder="YYYY-MM-DD" />
          </div>
          <div className="field">
            <label>Status</label>
            <input value={p.status ?? ''} onChange={(e) => setPayload({ status: e.target.value || undefined })} />
          </div>
        </>
      )}

      {record.category === 'maritime_event' && (
        <>
          <div className="field">
            <label>Event type</label>
            <input value={p.event_type ?? ''} onChange={(e) => setPayload({ event_type: e.target.value || undefined })} />
          </div>
          <div className="field">
            <label>Event date</label>
            <input value={p.event_date ?? ''} onChange={(e) => setPayload({ event_date: e.target.value || undefined })} placeholder="YYYY-MM-DD" />
          </div>
          <div className="field">
            <label>Status</label>
            <select value={p.event_status ?? 'monitoring'} onChange={(e) => setPayload({ event_status: e.target.value })}>
              {['monitoring', 'active', 'resolved'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="field wide">
            <label>Description</label>
            <textarea rows={3} value={p.description ?? ''} onChange={(e) => setPayload({ description: e.target.value || undefined })} />
          </div>
          <div className="field">
            <label>Affected area</label>
            <input value={p.affected_area ?? ''} onChange={(e) => setPayload({ affected_area: e.target.value || undefined })} />
          </div>
        </>
      )}

      {(record.category === 'rates_transit' || record.category === 'carrier_insight') && (
        <>
          <div className="field">
            <label>Carrier / provider</label>
            <input value={p.carrier ?? ''} onChange={(e) => setPayload({ carrier: e.target.value || undefined })} />
          </div>
          <div className="field">
            <label>Provider type</label>
            <select value={p.provider_type ?? ''} onChange={(e) => setPayload({ provider_type: (e.target.value || undefined) as any })}>
              <option value="">Not stated</option>
              {RATE_PROVIDER_TYPES.map((t) => (
                <option key={t} value={t}>{RATE_PROVIDER_LABEL[t]}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Rate</label>
            <input value={p.rate ?? ''} onChange={(e) => setPayload({ rate: e.target.value || undefined })} />
          </div>
          <div className="field">
            <label>Transit time</label>
            <input value={p.transit_time ?? ''} onChange={(e) => setPayload({ transit_time: e.target.value || undefined })} />
          </div>
          <div className="field wide">
            <label>Route / lane</label>
            <input value={p.route ?? ''} onChange={(e) => setPayload({ route: e.target.value || undefined })} />
          </div>
          <div className="field wide">
            <label>Scope note (preserved context)</label>
            <input value={p.scope_note ?? ''} onChange={(e) => setPayload({ scope_note: e.target.value || undefined })} />
          </div>
        </>
      )}

      {record.category === 'country_intel' && (
        <>
          <div className="field">
            <label>Country code (ISO2)</label>
            <input value={record.country_code ?? ''} onChange={(e) => onChange({ country_code: e.target.value.toUpperCase().slice(0, 2) || undefined })} />
          </div>
          <div className="field wide">
            <label>Logistics notes</label>
            <textarea rows={2} value={p.logistics_notes ?? ''} onChange={(e) => setPayload({ logistics_notes: e.target.value || undefined })} />
          </div>
          <div className="field wide">
            <label>Preferred carriers (comma separated)</label>
            <input
              value={(p.preferred_carriers ?? []).join(', ')}
              onChange={(e) => setPayload({ preferred_carriers: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })}
            />
          </div>
          <div className="field">
            <label>Freight insight</label>
            <input value={p.freight_insights ?? ''} onChange={(e) => setPayload({ freight_insights: e.target.value || undefined })} />
          </div>
          <div className="field">
            <label>Transit insight</label>
            <input value={p.transit_time_insights ?? ''} onChange={(e) => setPayload({ transit_time_insights: e.target.value || undefined })} />
          </div>
        </>
      )}

      <div className="field">
        <label>Publication date</label>
        <input value={record.publication_date ?? ''} onChange={(e) => onChange({ publication_date: e.target.value || undefined })} placeholder="YYYY-MM-DD" />
      </div>
      <div className="field">
        <label>Confidence</label>
        <select value={record.confidence} onChange={(e) => onChange({ confidence: e.target.value as any })}>
          {['explicit', 'source-reported', 'inferred', 'low'].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
