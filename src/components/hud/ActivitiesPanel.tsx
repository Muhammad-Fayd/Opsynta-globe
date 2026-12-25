/**
 * ActivitiesPanel — the right dashboard column in the reference layout:
 *   • "Total records" card with a smooth lime area chart, live delta badge
 *     and an info/expand affordance that opens the records panel
 *   • tall "Intelligence — share by category" card with the rounded vertical
 *     bar chart and a dot legend, all derived from the approved records.
 */

import { useMemo } from 'react';
import { useAppData } from '../../hooks/useStore';
import { useT } from '../../hooks/useLang';
import { store } from '../../services/store';
import { CATEGORY_LABEL, type IntelCategory } from '../../types';

const W = 300;
const H = 118;

const BAR_COLORS = ['#3D5CFE', '#93DC73', '#4D496C', '#FFB033', '#5AA9E6'];

const SHORT_LABEL: Record<IntelCategory, string> = {
  shipment: 'Shipments',
  country_intel: 'Country intel',
  carrier_insight: 'Carriers',
  port_info: 'Port info',
  agent_network: 'Agents',
  rates_transit: 'Rates',
  maritime_event: 'Maritime events',
  general_note: 'Notes',
};

/** Smooth Catmull-Rom → cubic Bézier curve with no axes or gridlines. */
function smoothPath(values: number[], w: number, h: number): string {
  if (values.length < 2) return '';
  const max = Math.max(...values, 1e-6);
  const pad = 6;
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

/**
 * Activity density over the last `days` days, built from the approved records'
 * timestamps with a gentle Gaussian kernel so a handful of records still reads
 * as a continuous trend line. Totals shown in the card remain exact counts.
 */
function activitySeries(days: number): number[] {
  const now = Date.now();
  const day = 86400000;
  const sigma = Math.max(1, days / 3.6);
  const out = new Array(days).fill(0);
  for (const r of store.records) {
    if (r.status !== 'approved') continue;
    const idxF = days - 1 - (now - new Date(r.created_at).getTime()) / day;
    if (idxF < -sigma * 2.5 || idxF > days - 1 + sigma * 2.5) continue;
    for (let i = 0; i < days; i++) out[i] += Math.exp(-((i - idxF) ** 2) / (2 * sigma * sigma));
  }
  return out;
}

function compact(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1)}m`;
  if (n >= 1000) return `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return String(n);
}

export function ActivitiesPanel({ onOpenRecords }: { onOpenRecords: () => void }) {
  const t = useT();
  const data = useAppData();

  const model = useMemo(() => {
    const approved = store.records.filter((r) => r.status === 'approved');
    const series = activitySeries(14);

    const week = approved.filter((r) => new Date(r.created_at).getTime() >= Date.now() - 7 * 86400000).length;
    const prevWeek = approved.filter((r) => {
      const t = new Date(r.created_at).getTime();
      return t >= Date.now() - 14 * 86400000 && t < Date.now() - 7 * 86400000;
    }).length;

    /* category shares for the bar chart */
    const counts = new Map<IntelCategory, number>();
    for (const r of approved) counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
    const total = approved.length;
    const categories = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([category, count]) => ({
        category,
        count,
        pct: total ? (count / total) * 100 : 0,
        label: SHORT_LABEL[category] ?? CATEGORY_LABEL[category],
      }));

    return { approved, series, week, prevWeek, total, categories };
  }, [data]);

  const line = smoothPath(model.series, W, H);
  const area = line ? `${line} L${W},${H} L0,${H} Z` : '';

  /* dot on the most recent non-zero point (or the last point) */
  const dotIndex = (() => {
    for (let i = model.series.length - 1; i >= 0; i--) if (model.series[i] > 0.02) return i;
    return model.series.length - 1;
  })();
  const max = Math.max(...model.series, 1e-6);
  const dotX = (dotIndex / (model.series.length - 1)) * 100;
  const dotY = ((H - 6 - (model.series[dotIndex] / max) * (H - 12)) / H) * 100;

  const deltaPct =
    model.prevWeek > 0
      ? Math.round(((model.week - model.prevWeek) / model.prevWeek) * 100)
      : model.week > 0
        ? null
        : 0;
  const positive = deltaPct == null ? true : deltaPct >= 0;

  const maxPct = Math.max(...model.categories.map((c) => c.pct), 1e-6);

  return (
    <div className="col-right">
      {/* total records + area chart */}
      <div className="order-card">
        <div className="order-head">
          <span className="order-k">{t('totalRecords')}</span>
          <button className="icon-ghost" onClick={onOpenRecords} title={t('recordsPanel')} aria-label={t('navRecords')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <line x1="12" y1="11" x2="12" y2="16" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </button>
        </div>
        <div className="order-big">{compact(model.total)}</div>

        <div className="order-chart" aria-hidden="true">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
            <defs>
              <linearGradient id="orderArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#93DC73" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#93DC73" stopOpacity="0" />
              </linearGradient>
            </defs>
            {area && <path d={area} fill="url(#orderArea)" />}
            {line && <path d={line} className="order-line" />}
          </svg>
          {model.total > 0 && (
            <>
              <span className="order-dot" style={{ left: `${dotX}%`, top: `${dotY}%` }} />
              <span
                className={`order-badge ${positive ? '' : 'order-badge-down'}`}
                style={{ left: `calc(${dotX}% - 58px)`, top: `max(0px, calc(${dotY}% - 33px))` }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  {positive ? <path d="M7 17 17 7M8 7h9v9" /> : <path d="M7 7l10 10M17 8v9H8" />}
                </svg>
                {deltaPct == null ? 'NEW' : `${deltaPct >= 0 ? '+' : ''}${deltaPct}%`}
              </span>
            </>
          )}
        </div>
      </div>

      {/* intelligence share bar chart */}
      <div className="bar-card">
        <div className="bar-head">
          <div>
            <h2 className="bar-title">{t('intelligence')}</h2>
            <div className="bar-sub">{t('shareByCategory')}</div>
          </div>
          <button className="icon-ghost" onClick={onOpenRecords} title={t('recordsPanel')} aria-label={t('navRecords')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 17 17 7" />
              <path d="M8 7h9v9" />
            </svg>
          </button>
        </div>

        {model.categories.length === 0 ? (
          <div className="bar-empty">{t('noApprovedIntel')}</div>
        ) : (
          <>
            <div className="bar-chart">
              {model.categories.map((c, i) => (
                <button
                  key={c.category}
                  className="bar-col"
                  onClick={onOpenRecords}
                  title={`${c.label}: ${c.count} record${c.count === 1 ? '' : 's'} (${c.pct.toFixed(1)}%)`}
                >
                  <span
                    className="bar-stack"
                    style={{ height: `${Math.max(8, (c.pct / maxPct) * 100)}%` }}
                  >
                    <span className="bar-pct">{c.pct.toFixed(1)}%</span>
                    <span
                      className="bar-fill"
                      style={{ background: BAR_COLORS[i % BAR_COLORS.length] }}
                    />
                  </span>
                </button>
              ))}
            </div>

            <div className="bar-legend">
              {model.categories.map((c, i) => (
                <div key={c.category} className="bar-legend-row">
                  <i className="bar-dot" style={{ background: BAR_COLORS[i % BAR_COLORS.length] }} />
                  <span className="bar-legend-k">{c.label}</span>
                  <span className="bar-legend-v">
                    {c.count} record{c.count === 1 ? '' : 's'}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
