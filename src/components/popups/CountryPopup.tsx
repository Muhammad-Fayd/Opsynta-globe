/**
 * CountryPopup — country-level logistics intelligence (Section 5).
 *
 * Opens on hover of a country polygon. Shows ONLY what approved records supply;
 * confirmed vs source-reported vs awaiting-verification are visually separated
 * and no field is ever fabricated. Countries with no information get a short,
 * graceful empty state.
 */

import { store } from '../../services/store';
import { CATEGORY_LABEL, CONFIDENCE_LABEL } from '../../types';

export function CountryPopup({ code, name }: { code: string; name: string }) {
  const items = store.countryIntel(code);
  const intel = items.filter((i) => i.category === 'country_intel');
  const rates = items.filter((i) => i.category === 'rates_transit');
  const carriers = items.filter((i) => i.category === 'carrier_insight');
  const agents = items.filter((i) => i.category === 'agent_network');
  const demo = items.some((i) => i.isDemo);

  return (
    <div className="popup popup-country">
      <header className="popup-head">
        <span className="popup-kicker">
          <i className="dot dot-blue" />
          {demo && <span className="chip chip-demo">DEMO</span>}
        </span>
        <h3>{name.toUpperCase()} — LOGISTICS INTELLIGENCE</h3>
      </header>

      <div className="popup-body">
        {items.length === 0 && (
          <p className="popup-empty">
            No published intelligence records for this country yet. Use Quick Intelligence Input to add
            rates, carriers, agents or notes.
          </p>
        )}

        {intel.map((i) => (
          <article key={i.recordId} className="country-block">
            <div className="country-block-title">
              {i.isDemo && <span className="chip chip-demo chip-inline">DEMO</span>}
              <span className="conf conf-reported">{CONFIDENCE_LABEL[i.confidence]}</span>
            </div>
            <ul className="kv-list">
              {i.preferredCarriers && i.preferredCarriers.length > 0 && (
                <li>
                  <span>Preferred shipping lines</span>
                  <b>{i.preferredCarriers.join(', ')}</b>
                </li>
              )}
              {i.freightInsights && (
                <li>
                  <span>Competitive freight rates</span>
                  <b>{i.freightInsights}</b>
                </li>
              )}
              {i.transitInsights && (
                <li>
                  <span>Best transit time</span>
                  <b>{i.transitInsights}</b>
                </li>
              )}
              {i.agentsCount != null && (
                <li>
                  <span>Local agents</span>
                  <b>{i.agentsCount}</b>
                </li>
              )}
              {i.notes && (
                <li>
                  <span>Logistics notes</span>
                  <b>{i.notes}</b>
                </li>
              )}
            </ul>
            {i.scopeNote && <p className="scope-note">{i.scopeNote}</p>}
            <p className="src-note">{i.sourceLabel}</p>
          </article>
        ))}

        {(rates.length > 0 || carriers.length > 0) && (
          <article className="country-block">
            <h4 className="mini-title">Reported rates &amp; carriers (scope preserved)</h4>
            {[...rates, ...carriers].map((item) => (
              <ul className="kv-list" key={item.recordId}>
                {item.carrier && (
                  <li>
                    <span>Carrier</span>
                    <b>{item.carrier}</b>
                  </li>
                )}
                {item.rate && (
                  <li>
                    <span>Rate</span>
                    <b>{item.rate}</b>
                  </li>
                )}
                {item.transitTime && (
                  <li>
                    <span>Transit time</span>
                    <b>{item.transitTime}</b>
                  </li>
                )}
                {item.route && (
                  <li>
                    <span>Route scope</span>
                    <b>{item.route}</b>
                  </li>
                )}
                {item.notes && (
                  <li>
                    <span>Note</span>
                    <b>{item.notes}</b>
                  </li>
                )}
                <li>
                  <span>Category</span>
                  <b className="muted">{CATEGORY_LABEL[item.category as keyof typeof CATEGORY_LABEL]}</b>
                </li>
                <li>
                  <span>Evidence</span>
                  <b className="muted">{CONFIDENCE_LABEL[item.confidence as keyof typeof CONFIDENCE_LABEL]} — {item.sourceLabel}</b>
                </li>
              </ul>
            ))}
          </article>
        )}

        {agents.length > 0 && (
          <article className="country-block">
            <h4 className="mini-title">Network &amp; agents</h4>
            {agents.map((item) => (
              <ul className="kv-list" key={item.recordId}>
                {item.carrier && (
                  <li>
                    <span>Company</span>
                    <b>{item.carrier}</b>
                  </li>
                )}
                {item.notes && (
                  <li>
                    <span>Note</span>
                    <b>{item.notes}</b>
                  </li>
                )}
              </ul>
            ))}
          </article>
        )}
      </div>
    </div>
  );
}
