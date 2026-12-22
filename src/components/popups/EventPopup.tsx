/**
 * EventPopup — maritime alert details (Section 6 of the spec).
 *
 * Opens on hover of an alert marker. Presents the event title, short
 * description, affected area, event date (what happened) vs publication date
 * (when the source reported it), source, latest update and status. Resolved
 * or archived events no longer appear on the globe at all.
 */

import { store } from '../../services/store';
import { CONFIDENCE_LABEL } from '../../types';

const EVENT_STATUS_LABEL: Record<string, string> = {
  monitoring: 'Monitoring',
  active: 'Active',
  resolved: 'Resolved',
};

export function EventPopup({ recordId }: { recordId: string }) {
  const record = store.record(recordId);
  if (!record) return null;
  const ev: any = record.payload;
  const source = store.sourceLabel(record);

  return (
    <div className="popup popup-event">
      <header className="popup-head">
        <span className="popup-kicker">
          <i className="dot dot-alert" />
          <span className={`chip chip-status-${ev.event_status || 'monitoring'}`}>
            {EVENT_STATUS_LABEL[ev.event_status || 'monitoring']}
          </span>
          {record.isDemo && <span className="chip chip-demo">DEMO</span>}
        </span>
        <h3>{ev.affected_area ? `${ev.affected_area.toUpperCase()} — MARITIME ALERT` : record.subject.toUpperCase()}</h3>
      </header>

      <div className="popup-body">
        <ul className="kv-list">
          <li>
            <span>Event</span>
            <b>{ev.event_type || 'Not stated'}</b>
          </li>
          <li>
            <span>Affected area</span>
            <b>{ev.affected_area || 'Not stated'}</b>
          </li>
          {ev.description && (
            <li className="kv-wide">
              <span>Impact</span>
              <b>{ev.description}</b>
            </li>
          )}
          {ev.event_date && (
            <li>
              <span>Event date</span>
              <b>{ev.event_date}</b>
            </li>
          )}
          {record.publication_date && (
            <li>
              <span>Published</span>
              <b>{record.publication_date}</b>
            </li>
          )}
          <li>
            <span>Source</span>
            <b>{source}</b>
          </li>
          {record.last_updated && (
            <li>
              <span>Last updated</span>
              <b>{record.last_updated.slice(0, 10)}</b>
            </li>
          )}
          <li>
            <span>Evidence</span>
            <b className="muted">{CONFIDENCE_LABEL[record.confidence]}</b>
          </li>
        </ul>

        {record.isDemo && (
          <p className="scope-note">
            Illustrative demo alert — not a statement that a disruption currently exists at this location.
          </p>
        )}
      </div>
    </div>
  );
}
