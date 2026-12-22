/**
 * Legend — compact horizontal strip at the bottom left of the globe,
 * matching the reference dashboards' dot-legend style. Kept data-driven:
 * the DEMO DATA chip only appears while demo records are published.
 */

import { useAppData } from '../../hooks/useStore';
import { store } from '../../services/store';

export function Legend() {
  useAppData();
  const demos = store.records.some((r) => r.isDemo && r.status === 'approved');

  return (
    <div className="legend" title="Hover markers and countries for intelligence popups">
      <div className="legend-row">
        <i className="swatch sw-sea" />
        <span>Sea route</span>
      </div>
      <div className="legend-row">
        <i className="swatch sw-air" />
        <span>Air route</span>
      </div>
      <div className="legend-row">
        <i className="swatch sw-info" />
        <span>Info</span>
      </div>
      <div className="legend-row">
        <i className="swatch sw-alert" />
        <span>Alert</span>
      </div>
      {demos && <span className="legend-demo-chip">DEMO DATA — illustrative</span>}
    </div>
  );
}
