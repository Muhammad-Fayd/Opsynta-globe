/**
 * PortPopup — active arrivals at a destination (Section 4 of the spec).
 *
 * Opens on hover of a destination marker. Lists every approved shipment whose
 * POD resolves to this location. POD is the primary focus; POL is shown for
 * route context. Demo records are clearly labelled.
 */

import { store } from '../../services/store';
import { CONFIDENCE_LABEL } from '../../types';
import type { ShipmentPopupItem, TransportMode } from '../../types';

const MODE_LABEL: Record<TransportMode, string> = {
  sea: 'Sea',
  air: 'Air',
  land: 'Land',
  unknown: 'Mode not stated',
};

export function PortPopup({ locationId, label }: { locationId: string; label: string }) {
  const shipments = store.portShipments(locationId);
  const demo = shipments.some((s) => s.isDemo);

  return (
    <div className="popup popup-port">
      <header className="popup-head">
        <span className="popup-kicker">
          <i className="dot dot-gold" />
          {demo && <span className="chip chip-demo">DEMO</span>}
        </span>
        <h3>{label.toUpperCase()} — ACTIVE ARRIVALS</h3>
      </header>

      {shipments.length === 0 && (
        <p className="popup-empty">No approved shipments arriving at this destination.</p>
      )}

      <div className="popup-body">
        {shipments.map((s: ShipmentPopupItem) => (
          <ShipmentRow key={s.recordId} s={s} />
        ))}
      </div>

      <footer className="popup-foot">
        Hover data comes from approved records only — see the Records panel for sources.
      </footer>
    </div>
  );
}

function ShipmentRow({ s }: { s: ShipmentPopupItem }) {
  return (
    <article className="shipment-row">
      <div className="shipment-title">
        <span className="mode-tag">{MODE_LABEL[s.mode] || '—'}</span>
        <strong>{s.commodity}</strong>
        {s.isDemo && <span className="chip chip-demo chip-inline">DEMO</span>}
      </div>
      <ul className="kv-list">
        {s.equipment && (
          <li>
            <span>Equipment</span>
            <b>{s.equipment}</b>
          </li>
        )}
        {s.weight && (
          <li>
            <span>Weight</span>
            <b>{s.weight}</b>
          </li>
        )}
        {s.polLabel && (
          <li>
            <span>POL</span>
            <b>{s.polLabel}</b>
          </li>
        )}
        {s.shippingLine && (
          <li>
            <span>{s.mode === 'air' ? 'Airline' : 'Shipping line'}</span>
            <b>{s.shippingLine}</b>
          </li>
        )}
        <li>
          <span>Status</span>
          <b>{s.status}</b>
        </li>
        {s.eta && (
          <li>
            <span>ETA</span>
            <b>{s.eta}</b>
          </li>
        )}
        <li>
          <span>Evidence</span>
          <b className="muted">
            {CONFIDENCE_LABEL[s.confidence]}
            {s.sourceLabel ? ` — ${s.sourceLabel}` : ''}
          </b>
        </li>
      </ul>
    </article>
  );
}
