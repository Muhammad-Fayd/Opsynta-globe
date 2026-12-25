/**
 * StatColumn — the left dashboard column in the reference layout:
 *   • "Total" sparkline card with a working week / month / year range chip
 *   • three borderless status blocks (On the way / Delivered / Waiting)
 *   • the bottom-left SHIPMENTS block with monthly & yearly totals and
 *     trend deltas against the previous period.
 *
 * Every figure comes from the live store; nothing is hardcoded.
 */

import { useMemo, useState } from 'react';
import { useAppData } from '../../hooks/useStore';
import { useT } from '../../hooks/useLang';
import { store } from '../../services/store';

const RANGES = [
  { key: 'week', label: 'This week', days: 7 },
  { key: 'month', label: 'This month', days: 30 },
  { key: 'year', label: 'This year', days: 365 },
] as const;

/**
 * Activity density of approved records over the last N days. Each record
 * contributes a narrow Gaussian bump around its creation day, so sparse data
 * still reads as a smooth trend line; the headline totals stay exact counts.
 */
function dailyCounts(days: number): number[] {
  const now = Date.now();
  const sigma = Math.max(1, days / 4.5);
  const buckets = new Array(days).fill(0);
  for (const r of store.records) {
    if (r.status !== 'approved') continue;
    const idxF = days - 1 - (now - new Date(r.created_at).getTime()) / 86400000;
    if (idxF < -sigma * 2.5 || idxF > days - 1 + sigma * 2.5) continue;
    for (let i = 0; i < days; i++) buckets[i] += Math.exp(-((i - idxF) ** 2) / (2 * sigma * sigma));
  }
  return buckets;
}

/** Activity density of approved records per month over the last N months. */
function monthlyCounts(months: number): number[] {
  const now = new Date();
  const sigma = 0.62;
  const buckets = new Array(months).fill(0);
  for (const r of store.records) {
    if (r.status !== 'approved') continue;
    const d = new Date(r.created_at);
    const diff = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth()) + (now.getDate() - d.getDate()) / 30;
    const idxF = months - 1 - diff;
    if (idxF < -sigma * 2.5 || idxF > months - 1 + sigma * 2.5) continue;
    for (let i = 0; i < months; i++) buckets[i] += Math.exp(-((i - idxF) ** 2) / (2 * sigma * sigma));
  }
  return buckets;
}

/** Catmull-Rom → cubic Bezier: smooth chart curves with no gridlines. */
function smoothPath(values: number[], w: number, h: number): string {
  if (values.length < 2) return '';
  const max = Math.max(...values, 1);
  const pad = 4;
  const pts = values.map((v, i) => ({
    x: (i / (values.length - 1)) * w,
    y: h - pad - (v / max) * (h - pad * 2),
  }));
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

function compact(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1)}m`;
  if (n >= 1000) return `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return String(n);
}

function delta(cur: number, prev: number): string {
  if (prev > 0) return `${cur >= prev ? '+' : ''}${Math.round(((cur - prev) / prev) * 100)}%`;
  return cur > 0 ? 'NEW' : '0%';
}

function statusOf(r: { payload: unknown }): string {
  return String((r.payload as any)?.status ?? '').toLowerCase();
}

export function StatColumn() {
  const t = useT();
  const data = useAppData();
  const [rangeIdx, setRangeIdx] = useState(0);

  const model = useMemo(() => {
    const approved = store.records.filter((r) => r.status === 'approved');
    const shipments = approved.filter((r) => r.category === 'shipment');

    const inTransit = shipments.filter((r) =>
      ['transit', 'depart', 'sail', 'load', 'on the way'].some((k) => statusOf(r).includes(k))
    ).length;
    const delivered = shipments.filter((r) =>
      ['arriv', 'deliver', 'discharg'].some((k) => statusOf(r).includes(k))
    ).length;
    const waiting = shipments.filter((r) =>
      ['wait', 'pending', 'hold', 'booked', 'ready'].some((k) => statusOf(r).includes(k))
    ).length;

    const now = Date.now();
    const day = 86400000;
    const inWindow = (r: { created_at: string }, from: number, to: number) => {
      const t = new Date(r.created_at).getTime();
      return t >= now - from && t < now - to;
    };

    const monthly = shipments.filter((r) => inWindow(r, 30 * day, 0)).length;
    const monthlyPrev = shipments.filter((r) => inWindow(r, 60 * day, 30 * day)).length;
    const yearly = shipments.filter((r) => inWindow(r, 365 * day, 0)).length;
    const yearlyPrev = shipments.filter((r) => inWindow(r, 730 * day, 365 * day)).length;

    return { approved, shipments, inTransit, delivered, waiting, monthly, monthlyPrev, yearly, yearlyPrev };
  }, [data]);

  const range = RANGES[rangeIdx];
  const series = range.key === 'year' ? monthlyCounts(12) : dailyCounts(range.days);
  /* headline figure is the exact count of approved records in the range;
     the smoothed series only drives the sparkline shape */
  const rangeStart = Date.now() - range.days * 86400000;
  const total = model.approved.filter((r) => new Date(r.created_at).getTime() >= rangeStart).length;
  const spark = smoothPath(series, 92, 34);

  const cycleRange = () => setRangeIdx((i) => (i + 1) % RANGES.length);

  return (
    <div className="col-left">
      {/* total card with sparkline */}
      <div className="spark-card">
        <div className="spark-card-head">
          <span className="spark-k">{t('statTotal')}</span>
          <button className="range-chip" onClick={cycleRange} title={t('changeRange')}>
            {range.label}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>
        <div className="spark-card-body">
          <span className="spark-big">{compact(total)}</span>
          <svg className="spark-svg" viewBox="0 0 92 34" preserveAspectRatio="none" aria-hidden="true">
            {spark && <path d={spark} />}
          </svg>
        </div>
      </div>

      {/* three borderless status blocks */}
      <div className="status-tiles">
        <div className="status-tile">
          <span className="status-ico status-ico-blue">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17.8 19.2 16 11l1-1-1-4-3 1-3-1-1 4 1 1-1.8 8.2" transform="translate(0 2)" />
              <path d="M2 12h20" transform="translate(0 -2)" />
            </svg>
          </span>
          <span className="status-copy">
            <span className="status-k">{t('onTheWay')}</span>
            <span className="status-v">{compact(model.inTransit)}</span>
          </span>
        </div>

        <div className="status-tile">
          <span className="status-ico status-ico-lime">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
              <path d="M8 12.2l2.7 2.7L16.4 9" />
            </svg>
          </span>
          <span className="status-copy">
            <span className="status-k">{t('delivered')}</span>
            <span className="status-v">{compact(model.delivered)}</span>
          </span>
        </div>

        <div className="status-tile">
          <span className="status-ico status-ico-amber">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3 3 8l9 5 9-5-9-5z" />
              <path d="M3 12.5 12 17.5l9-5" />
              <path d="M3 17 12 22l9-5" />
            </svg>
          </span>
          <span className="status-copy">
            <span className="status-k">{t('waiting')}</span>
            <span className="status-v">{compact(model.waiting)}</span>
          </span>
        </div>
      </div>

      {/* bottom-left monthly / yearly block */}
      <div className="ship-stats">
        <div className="micro-label">{t('shipments')}</div>

        <div className="ship-period">
          <div className="ship-period-k">{t('monthly')}</div>
          <div className="ship-period-v">
            {model.monthly.toLocaleString('en-US')}
            <span className={`delta ${model.monthlyPrev === 0 && model.monthly > 0 ? 'delta-new' : ''}`}>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 4 3 14h6v6h6v-6h6z" />
              </svg>
              {delta(model.monthly, model.monthlyPrev)}
            </span>
          </div>
          <div className="ship-period-sub">{t('comparedTo')} {model.monthlyPrev.toLocaleString('en-US')} {t('lastMonth')}</div>
        </div>

        <div className="ship-divider" />

        <div className="ship-period">
          <div className="ship-period-k">{t('yearly')}</div>
          <div className="ship-period-v">
            {model.yearly.toLocaleString('en-US')}
            <span className={`delta ${model.yearlyPrev === 0 && model.yearly > 0 ? 'delta-new' : ''}`}>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 4 3 14h6v6h6v-6h6z" />
              </svg>
              {delta(model.yearly, model.yearlyPrev)}
            </span>
          </div>
          <div className="ship-period-sub">{t('comparedTo')} {model.yearlyPrev.toLocaleString('en-US')} {t('lastYear')}</div>
        </div>
      </div>
    </div>
  );
}
