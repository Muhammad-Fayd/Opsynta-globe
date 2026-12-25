/**
 * Legend — compact horizontal strip at the bottom left of the globe,
 * matching the reference dashboards' dot-legend style. Kept data-driven:
 * the DEMO DATA chip only appears while demo records are published.
 */

import { useAppData } from '../../hooks/useStore';
import { useT } from '../../hooks/useLang';
import { store } from '../../services/store';

export function Legend() {
  useAppData();
  const t = useT();
  const demos = store.records.some((r) => r.isDemo && r.status === 'approved');

  return (
    <div className="legend">
      <div className="legend-row">
        <i className="swatch sw-sea" />
        <span>{t('seaRoute')}</span>
      </div>
      <div className="legend-row">
        <i className="swatch sw-air" />
        <span>{t('airRoute')}</span>
      </div>
      <div className="legend-row">
        <i className="swatch sw-info" />
        <span>{t('info')}</span>
      </div>
      <div className="legend-row">
        <i className="swatch sw-alert" />
        <span>{t('alerts')}</span>
      </div>
      <div className="legend-row">
        <i className="sw-partner" />
        <span>{t('partnerCoverage')}</span>
      </div>
      {demos && <span className="legend-demo-chip">{t('demoData')}</span>}
    </div>
  );
}
