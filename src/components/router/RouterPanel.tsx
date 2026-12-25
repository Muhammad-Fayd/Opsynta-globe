/**
 * RouterPanel — ROUTER operations prototype panel.
 *
 * Tabs: Requests → Dispatch (manual Match & Assign) → Shipments (+ Shipment
 * Room) → Partners (internal candidate directory derived from the companies
 * dataset). Everything here runs on the local ROUTER prototype store
 * (`router-v1`): demo-labelled, browser-only, no external delivery claimed.
 * Invitations go ONLY to partners an operator explicitly selects.
 */

import { useEffect, useMemo, useState } from 'react';
import { useT } from '../../hooks/useLang';
import { useRouterData } from '../../hooks/useRouter';
import { routerStore } from '../../router/store';
import type { PartnerInvitation, Shipment } from '../../router/types';

export type RouterTab = 'requests' | 'dispatch' | 'shipments' | 'partners';

function chipClass(status: string): string {
  if (['COMPLETED', 'CONFIRMED', 'QUALIFIED', 'OFFER_SUBMITTED', 'ACCEPTED_FOR_WORKFLOW'].includes(status)) return 'fc-a';
  if (['IN_PROGRESS', 'ASSESSMENT_ACCEPTED', 'UNDER_REVIEW', 'SENT'].includes(status)) return 'fc-b';
  if (['AT_RISK', 'NEEDS_INFO', 'ACTION_REQUIRED', 'OPEN', 'PROPOSED'].includes(status)) return 'fc-c';
  if (['DECLINED', 'CANCELLED', 'EXPIRED'].includes(status)) return 'fc-d';
  return 'fc-d';
}

function StatusChip({ status }: { status: string }) {
  return <span className={`fert-class ${chipClass(status)}`}>{status.split('_').join(' ')}</span>;
}

function InvitationRow({ inv, onNotify }: { inv: PartnerInvitation; onNotify: (m: string, k?: 'ok' | 'warn') => void }) {
  const t = useT();
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [validity, setValidity] = useState('');
  const canRespond = inv.status === 'SENT' || inv.status === 'ASSESSMENT_ACCEPTED';

  const respond = (action: 'accept_assess' | 'decline' | 'clarify' | 'offer') => {
    const ok = routerStore.respondToInvitation(inv.id, action, {
      amountLabel: amount.trim(),
      currency: currency.trim() || 'USD',
      validity: validity.trim() || undefined,
    });
    onNotify(ok ? `${inv.partnerName}: ${action}` : 'Transition not allowed from current status.', ok ? 'ok' : 'warn');
    if (ok) {
      setAmount('');
      setValidity('');
    }
  };

  return (
    <div className="fert-supplier">
      <div className="fert-supplier-head">
        <b>{inv.partnerName}</b>
        <StatusChip status={inv.status} />
        {inv.deadline && <span className="fert-note">⏳ {inv.deadline}</span>}
      </div>
      <p className="fert-note">
        {inv.legScope} · {inv.reason}
      </p>
      {inv.offer && (
        <p className="fert-note">
          Offer: <b>{inv.offer.amountLabel} {inv.offer.currency}</b>
          {inv.offer.validity ? ` · valid ${inv.offer.validity}` : ''}
        </p>
      )}
      {canRespond && (
        <div className="router-invite-actions">
          <span className="fert-note">{t('recordResponse')}</span>
          <div className="router-btn-row">
            <button className="btn" onClick={() => respond('accept_assess')}>{t('acceptAssess')}</button>
            <button className="btn" onClick={() => respond('decline')}>{t('decline')}</button>
            <button className="btn" onClick={() => respond('clarify')}>{t('clarify')}</button>
          </div>
          <div className="router-btn-row">
            <input className="rates-search router-offer-input" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={t('offerAmount')} aria-label={t('offerAmount')} />
            <input className="rates-search router-offer-input router-offer-cur" value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label="Currency" />
            <input className="rates-search router-offer-input" value={validity} onChange={(e) => setValidity(e.target.value)} placeholder={t('offerValidity')} aria-label={t('offerValidity')} />
            <button className="btn" onClick={() => respond('offer')}>{t('submitOffer')}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ShipmentRoom({ shipment, onBack }: { shipment: Shipment; onBack: () => void }) {
  const t = useT();
  useRouterData();
  const [body, setBody] = useState('');
  const [visibility, setVisibility] = useState<'internal' | 'participants'>('participants');
  const [docName, setDocName] = useState('');
  const messages = routerStore.roomMessages(shipment.id, true);
  const documents = routerStore.roomDocuments(shipment.id);
  const tasks = routerStore.roomTasks(shipment.id);

  return (
    <div>
      <button className="btn" onClick={onBack}>← {t('backToShipments')}</button>
      <h3 className="mini-title">{shipment.reference} — Shipment Room</h3>
      {shipment.isDemo && <span className="chip chip-demo">DEMO</span>}
      <p className="fert-note">
        {shipment.customerName} · {shipment.legs.length} leg(s)
      </p>

      <h4 className="mini-title">Service legs</h4>
      <div className="fert-supplier-list">
        {shipment.legs.map((leg) => (
          <div className="fert-supplier" key={leg.id}>
            <div className="fert-supplier-head">
              <b>{leg.label}</b>
              <StatusChip status={leg.status} />
            </div>
            <p className="fert-note">{leg.providerName ?? 'Provider not assigned'}</p>
          </div>
        ))}
      </div>

      <h4 className="mini-title">Correspondence</h4>
      <div className="fert-supplier-list">
        {messages.map((m) => (
          <div className="fert-supplier" key={m.id}>
            <div className="fert-supplier-head">
              <b>{m.authorLabel}</b>
              <span className={`fert-class ${m.visibility === 'internal' ? 'fc-c' : 'fc-b'}`}>
                {m.visibility === 'internal' ? t('roomInternal') : t('roomParticipants')}
              </span>
              <span className="fert-note">{m.createdAt.slice(0, 10)}</span>
            </div>
            <p className="company-evidence">{m.body}</p>
          </div>
        ))}
        {messages.length === 0 && <div className="rates-empty">No messages yet.</div>}
      </div>
      <div className="router-room-form">
        <textarea
          className="rates-search router-msg-input"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={t('messageBody')}
          aria-label={t('messageBody')}
          rows={2}
        />
        <select className="rates-select" value={visibility} onChange={(e) => setVisibility(e.target.value as 'internal' | 'participants')} aria-label={t('participantsVisible')}>
          <option value="participants">{t('participantsVisible')}</option>
          <option value="internal">{t('internalNote')}</option>
        </select>
        <button
          className="btn"
          onClick={() => {
            if (routerStore.addMessage(shipment.id, visibility, body)) setBody('');
          }}
        >
          {t('addMessage')}
        </button>
      </div>

      <h4 className="mini-title">Documents (metadata only)</h4>
      <div className="fert-supplier-list">
        {documents.map((d) => (
          <div className="fert-supplier" key={d.id}>
            <div className="fert-supplier-head">
              <b>{d.name}</b>
              <StatusChip status={d.status} />
              <span className="fert-note">v{d.version} · {d.addedBy}</span>
            </div>
          </div>
        ))}
        {documents.length === 0 && <div className="rates-empty">No documents yet.</div>}
      </div>
      <div className="router-room-form">
        <input className="rates-search" value={docName} onChange={(e) => setDocName(e.target.value)} placeholder={t('documentName')} aria-label={t('addDocument')} />
        <button
          className="btn"
          onClick={() => {
            if (routerStore.addDocument(shipment.id, docName)) setDocName('');
          }}
        >
          {t('addDocument')}
        </button>
      </div>

      <h4 className="mini-title">Tasks</h4>
      <div className="fert-supplier-list">
        {tasks.map((task) => (
          <div className="fert-supplier" key={task.id}>
            <div className="fert-supplier-head">
              <b>{task.title}</b>
              <StatusChip status={task.status} />
              <span className="fert-note">{task.ownerLabel}{task.dueDate ? ` · ${task.dueDate}` : ''}</span>
              {task.status !== 'COMPLETED' && (
                <button className="btn" onClick={() => routerStore.setTaskStatus(task.id, 'COMPLETED')}>
                  {t('markTaskDone')}
                </button>
              )}
            </div>
          </div>
        ))}
        {tasks.length === 0 && <div className="rates-empty">No tasks yet.</div>}
      </div>
    </div>
  );
}

export function RouterPanel({
  open,
  onClose,
  initialTab,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  initialTab: RouterTab;
  onNotify: (msg: string, kind?: 'ok' | 'warn' | 'err') => void;
}) {
  const t = useT();
  const data = useRouterData();
  const [tab, setTab] = useState<RouterTab>(initialTab);
  const [selectedRequestId, setSelectedRequestId] = useState<string>('');
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [legScope, setLegScope] = useState('');
  const [reason, setReason] = useState('');
  const [deadline, setDeadline] = useState('');
  const [roomShipmentId, setRoomShipmentId] = useState<string | null>(null);
  const [reqForm, setReqForm] = useState({ customer: '', origin: '', destination: '', cargo: '', equipment: '', scope: '' });

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setRoomShipmentId(null);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const candidates = useMemo(() => routerStore.candidates(), [data]);
  const matchedCount = candidates.filter((c) => c.matchedLocationId).length;
  const activeRequestId =
    selectedRequestId && data.requests.some((r) => r.id === selectedRequestId)
      ? selectedRequestId
      : data.requests.find((r) => r.status === 'QUALIFIED')?.id ?? data.requests[0]?.id ?? '';
  const activeRequest = data.requests.find((r) => r.id === activeRequestId);
  const roomShipment = roomShipmentId ? routerStore.shipment(roomShipmentId) : undefined;

  if (!open) return null;

  const toggleChecked = (key: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const createInvitations = () => {
    if (!activeRequest) return;
    if (checked.size === 0) {
      onNotify(t('selectPartners'), 'warn');
      return;
    }
    const created = routerStore.createInvitations(activeRequest.id, [...checked], {
      legScope: legScope.trim() || `${activeRequest.originLabel} → ${activeRequest.destinationLabel}`,
      reason: reason.trim() || 'Manual selection by ROUTER ops.',
      deadline: deadline || undefined,
    });
    onNotify(`Created ${created.length} invitation(s) — only selected partners.`, 'ok');
    setSelectedRequestId(activeRequest.id);
    setChecked(new Set());
  };

  const createShipment = (requestId: string) => {
    const shipment = routerStore.createShipmentFromRequest(requestId);
    if (shipment) {
      onNotify(`Shipment ${shipment.reference} created.`, 'ok');
      setTab('shipments');
    }
  };

  return (
    <div className="modal-veil" onClick={onClose}>
      <div
        className="modal rates-modal fert-modal router-modal"
        role="dialog"
        aria-modal="true"
        aria-label={t('routerTitle')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <h2>{t('routerTitle')}</h2>
            <div className="sub">{t('routerPrototypeNote')}</div>
          </div>
          <button className="btn" onClick={() => { routerStore.resetDemo(); onNotify(t('routerResetDemo'), 'ok'); }}>
            {t('routerResetDemo')}
          </button>
          <button className="close-x" onClick={onClose} aria-label={`${t('closePanel')} ${t('routerTitle')}`}>×</button>
        </div>

        <div className="router-tabs" role="tablist" aria-label={t('routerTitle')}>
          {(
            [
              ['requests', t('navRecords')],
              ['dispatch', t('navDispatch')],
              ['shipments', t('navShipments')],
              ['partners', t('navCompanies')],
            ] as [RouterTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key && !roomShipmentId}
              className={`btn router-tab ${tab === key && !roomShipmentId ? 'active' : ''}`}
              onClick={() => {
                setTab(key);
                setRoomShipmentId(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="modal-body companies-body">
          {roomShipment ? (
            <ShipmentRoom shipment={roomShipment} onBack={() => setRoomShipmentId(null)} />
          ) : tab === 'requests' ? (
            <section className="rates-section">
              <h3 className="mini-title">{t('navRecords')}</h3>
              <div className="fert-context">
                <b>{t('newRequest')}</b>
                <p>{t('routerPrototypeNote')}</p>
              </div>
              <div className="router-room-form">
                <input className="rates-search" value={reqForm.customer} onChange={(e) => setReqForm({ ...reqForm, customer: e.target.value })} placeholder={t('customerName')} aria-label={t('customerName')} />
                <input className="rates-search" value={reqForm.origin} onChange={(e) => setReqForm({ ...reqForm, origin: e.target.value })} placeholder={t('originLabel')} aria-label={t('originLabel')} />
                <input className="rates-search" value={reqForm.destination} onChange={(e) => setReqForm({ ...reqForm, destination: e.target.value })} placeholder={t('destinationLabel')} aria-label={t('destinationLabel')} />
                <input className="rates-search" value={reqForm.cargo} onChange={(e) => setReqForm({ ...reqForm, cargo: e.target.value })} placeholder={t('cargoLabel')} aria-label={t('cargoLabel')} />
                <input className="rates-search" value={reqForm.equipment} onChange={(e) => setReqForm({ ...reqForm, equipment: e.target.value })} placeholder={t('equipmentLabel')} aria-label={t('equipmentLabel')} />
                <input className="rates-search" value={reqForm.scope} onChange={(e) => setReqForm({ ...reqForm, scope: e.target.value })} placeholder={t('serviceScopeLabel')} aria-label={t('serviceScopeLabel')} />
                <button
                  className="btn"
                  onClick={() => {
                    const created = routerStore.createRequest({
                      customerName: reqForm.customer,
                      originLabel: reqForm.origin,
                      destinationLabel: reqForm.destination,
                      cargo: reqForm.cargo,
                      equipment: reqForm.equipment || undefined,
                      serviceScope: reqForm.scope,
                    });
                    if (!created) {
                      onNotify(t('requestIncomplete'), 'warn');
                      return;
                    }
                    onNotify(`${t('requestCreated')} ${created.reference}`, 'ok');
                    setReqForm({ customer: '', origin: '', destination: '', cargo: '', equipment: '', scope: '' });
                  }}
                >
                  {t('createRequestBtn')}
                </button>
              </div>
              <div className="fert-supplier-list">
                {data.requests.map((r) => (
                  <div className="fert-supplier" key={r.id}>
                    <div className="fert-supplier-head">
                      <b>{r.reference}</b>
                      {r.isDemo && <span className="chip chip-demo">DEMO</span>}
                      <StatusChip status={r.status} />
                    </div>
                    <p className="fert-note">
                      {r.customerName} · {r.originLabel} → {r.destinationLabel} · {r.cargo}
                      {r.equipment ? ` · ${r.equipment}` : ''}
                    </p>
                    <p className="fert-note">{r.serviceScope}{r.notes ? ` — ${r.notes}` : ''}</p>
                    <div className="router-btn-row">
                      <button className="btn" onClick={() => { routerStore.setRequestStatus(r.id, 'QUALIFIED'); onNotify(`${r.reference} qualified.`, 'ok'); }}>{t('qualify')}</button>
                      <button className="btn" onClick={() => { routerStore.setRequestStatus(r.id, 'NEEDS_INFO'); onNotify(`${r.reference}: needs information.`, 'warn'); }}>{t('requestInfo')}</button>
                      {(r.status === 'QUALIFIED' || r.status === 'MATCHING') && (
                        <button className="btn" onClick={() => createShipment(r.id)}>{t('createShipment')}</button>
                      )}
                      <button className="btn" onClick={() => { setSelectedRequestId(r.id); setTab('dispatch'); }}>{t('navDispatch')}</button>
                    </div>
                  </div>
                ))}
                {data.requests.length === 0 && <div className="rates-empty">No requests yet.</div>}
              </div>
            </section>
          ) : tab === 'dispatch' ? (
            <section className="rates-section">
              <h3 className="mini-title">{t('navDispatch')} — Manual Match &amp; Assign</h3>
              <select
                className="rates-select"
                value={activeRequestId}
                onChange={(e) => setSelectedRequestId(e.target.value)}
                aria-label={t('navRecords')}
              >
                {data.requests.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.reference} — {r.originLabel} → {r.destinationLabel} ({r.status})
                  </option>
                ))}
              </select>
              <p className="fert-note">{t('selectPartners')}</p>
              <div className="fert-supplier-list">
                {candidates.map((c) => (
                  <label className="fert-supplier router-candidate" key={c.key}>
                    <input type="checkbox" checked={checked.has(c.key)} onChange={() => toggleChecked(c.key)} />
                    <span className="router-candidate-body">
                      <b>{c.name}</b>
                      <span className="fert-note">
                        {c.locationLabel} · {c.role} · {c.verification} · {c.matchedLocationId ? t('onGlobeMatched') : t('noGlobeMatch')}
                      </span>
                      <span className="fert-note">{c.services || 'Services not stated'}</span>
                    </span>
                  </label>
                ))}
                {candidates.length === 0 && <div className="rates-empty">No partner candidates in the current directory.</div>}
              </div>
              <div className="router-room-form">
                <input className="rates-search" value={legScope} onChange={(e) => setLegScope(e.target.value)} placeholder={t('legScope')} aria-label={t('legScope')} />
                <input className="rates-search" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('assignmentReason')} aria-label={t('assignmentReason')} />
                <input className="rates-search router-deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} aria-label={t('responseDeadline')} />
                <button className="btn" onClick={createInvitations}>{t('createInvitations')}</button>
              </div>
              {activeRequest && (
                <>
                  <h4 className="mini-title">
                    Invitations — {activeRequest.reference}
                  </h4>
                  <div className="fert-supplier-list">
                    {routerStore.invitationsForRequest(activeRequest.id).map((inv) => (
                      <InvitationRow key={inv.id} inv={inv} onNotify={onNotify} />
                    ))}
                    {routerStore.invitationsForRequest(activeRequest.id).length === 0 && (
                      <div className="rates-empty">No invitations yet for this request.</div>
                    )}
                  </div>
                </>
              )}
            </section>
          ) : tab === 'shipments' ? (
            <section className="rates-section">
              <h3 className="mini-title">{t('navShipments')}</h3>
              <div className="fert-supplier-list">
                {data.shipments.map((s) => (
                  <div className="fert-supplier" key={s.id}>
                    <div className="fert-supplier-head">
                      <b>{s.reference}</b>
                      {s.isDemo && <span className="chip chip-demo">DEMO</span>}
                      <StatusChip status={s.status} />
                      <button className="btn" onClick={() => setRoomShipmentId(s.id)}>{t('openRoom')}</button>
                    </div>
                    <p className="fert-note">{s.customerName}</p>
                    {s.legs.map((leg) => (
                      <div className="router-leg-row" key={leg.id}>
                        <span>
                          <b>{leg.label}</b> · {leg.providerName ?? '—'}
                        </span>
                        <StatusChip status={leg.status} />
                        <span className="router-btn-row">
                          {(leg.status === 'PROPOSED' || leg.status === 'AWAITING_PARTY_CONFIRMATION') && (
                            <button className="btn" onClick={() => routerStore.setLegStatus(s.id, leg.id, 'CONFIRMED')}>{t('confirmLeg')}</button>
                          )}
                          {leg.status === 'CONFIRMED' && (
                            <button className="btn" onClick={() => routerStore.setLegStatus(s.id, leg.id, 'IN_PROGRESS')}>{t('startLeg')}</button>
                          )}
                          {(leg.status === 'IN_PROGRESS' || leg.status === 'AT_RISK') && (
                            <>
                              <button className="btn" onClick={() => routerStore.setLegStatus(s.id, leg.id, 'COMPLETED')}>{t('completeLeg')}</button>
                              {leg.status === 'IN_PROGRESS' && (
                                <button className="btn" onClick={() => routerStore.setLegStatus(s.id, leg.id, 'AT_RISK')}>{t('markAtRisk')}</button>
                              )}
                            </>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
                {data.shipments.length === 0 && <div className="rates-empty">No shipments yet.</div>}
              </div>
            </section>
          ) : (
            <section className="rates-section">
              <h3 className="mini-title">{t('navCompanies')}</h3>
              <p className="fert-note">
                {matchedCount} / {candidates.length} candidates matched exactly to a gazetteer location
                (globe markers). Unmatched partners are listed without invented coordinates.
              </p>
              <div className="fert-supplier-list">
                {candidates.map((c) => (
                  <div className="fert-supplier" key={c.key}>
                    <div className="fert-supplier-head">
                      <b>{c.name}</b>
                      <span className={`fert-class ${c.matchedLocationId ? 'fc-b' : 'fc-d'}`}>
                        {c.matchedLocationId ? t('onGlobeMatched') : t('noGlobeMatch')}
                      </span>
                    </div>
                    <p className="fert-note">
                      {c.locationLabel} · {c.role} · {c.categoryLabel} · Evidence: {c.verification}
                    </p>
                    <p className="fert-note">{c.services || 'Services not stated'}</p>
                  </div>
                ))}
                {candidates.length === 0 && <div className="rates-empty">No partner candidates in the current directory.</div>}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
