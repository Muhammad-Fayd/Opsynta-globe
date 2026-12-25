/**
 * PartnerPopup — ROUTER partner coverage summary (internal prototype).
 *
 * Shown when hovering a partner marker on the globe. Data is derived live
 * from the companies directory; only partners whose location matched a
 * gazetteer entry exactly get a marker, so no coordinates are invented.
 * This is an internal ops view — not a public directory card.
 */

import { routerStore } from '../../router/store';

export function PartnerPopup({ partnerKey }: { partnerKey: string }) {
  const candidate = routerStore.candidateByKey(partnerKey);
  if (!candidate) {
    return (
      <div className="popup popup-partner">
        <p className="popup-empty">Partner candidate not found in the current directory.</p>
      </div>
    );
  }

  return (
    <div className="popup popup-partner">
      <header className="popup-head">
        <span className="popup-kicker">
          <i className="dot dot-partner" />
          ROUTER PARTNER NETWORK
        </span>
        <h3>{candidate.name.toUpperCase()}</h3>
      </header>
      <div className="popup-body">
        <ul className="kv-list">
          <li>
            <span>Location</span>
            <b>{candidate.locationLabel}</b>
          </li>
          <li>
            <span>Role</span>
            <b>{candidate.role}</b>
          </li>
          <li>
            <span>Section</span>
            <b>{candidate.categoryLabel}</b>
          </li>
          <li>
            <span>Services</span>
            <b>{candidate.services || 'Not stated'}</b>
          </li>
          <li>
            <span>Evidence</span>
            <b className="muted">{candidate.verification}</b>
          </li>
          <li>
            <span>Map match</span>
            <b>{candidate.matchedLocationName ?? 'No exact gazetteer match'}</b>
          </li>
        </ul>
      </div>
      <footer className="popup-foot">
        Internal ROUTER view — partner contact details stay in the Partners panel.
      </footer>
    </div>
  );
}
