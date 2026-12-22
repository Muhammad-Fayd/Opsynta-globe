/**
 * KPI strip (left column) — counts derived ONLY from the live store, in the
 * spirit of the reference image's metric cards without turning into a
 * reporting dashboard. Gold underline bars match the reference identity.
 */

import { store } from '../../services/store';
import { useAppData } from '../../hooks/useStore';

export function KpiStrip() {
  useAppData(); // re-render on any store change
  const { shipments, destinations, countries, alerts } = store.kpis();

  const items: { value: number | string; label: string }[] = [
    { value: shipments, label: 'Active shipments' },
    { value: destinations, label: 'Destinations monitored' },
    { value: countries, label: 'Countries with intel' },
    { value: alerts, label: 'Maritime alerts' },
  ];

  return (
    <div className="kpi-strip">
      {items.map((k) => (
        <div className="kpi-card" key={k.label}>
          <div className="kpi-value">{k.value}</div>
          <div className="kpi-label">{k.label}</div>
        </div>
      ))}
    </div>
  );
}
