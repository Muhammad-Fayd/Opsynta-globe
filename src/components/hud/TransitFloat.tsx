/**
 * TransitFloat — the floating glass callout anchored to the white pulse pin on
 * the globe, plus the twin ultra-thin donut rings in the bottom centre-right.
 *
 * The callout shows shipments in the way / total and the month-over-month
 * change; the pointer line follows the pin through `opsynta:pin-screen`
 * events emitted by the active map view. Every figure is live store data.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useAppData } from '../../hooks/useStore';
import { useT } from '../../hooks/useLang';
import { store } from '../../services/store';

function DonutRing({ pct, color, label }: { pct: number; color: string; label: string }) {
  const r = 45;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, pct));
  const dash = `${(clamped * c) / 100} ${c}`;
  return (
    <div className="ring" title={`${label}: ${Math.round(clamped)}%`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="ring-track" cx="50" cy="50" r={r} />
        <circle
          className="ring-arc"
          cx="50"
          cy="50"
          r={r}
          stroke={color}
          strokeDasharray={dash}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <div className="ring-center">
        <span className="ring-pct">{Math.round(clamped)}%</span>
        <span className="ring-label">{label}</span>
      </div>
    </div>
  );
}

export function TransitFloat() {
  const t = useT();
  const data = useAppData();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const pinRef = useRef({ x: 0, y: 0, visible: false });

  const model = useMemo(() => {
    const approved = store.records.filter((r) => r.status === 'approved');
    const shipments = approved.filter((r) => r.category === 'shipment');
    const status = (r: any) => String((r.payload as any)?.status ?? '').toLowerCase();

    const inTransit = shipments.filter((r) => ['transit', 'depart', 'sail', 'load'].some((k) => status(r).includes(k))).length;
    const delivered = shipments.filter((r) => ['arriv', 'deliver', 'discharg'].some((k) => status(r).includes(k))).length;
    const total = shipments.length;

    const now = Date.now();
    const day = 86400000;
    const thisMonth = shipments.filter((r) => new Date(r.created_at).getTime() >= now - 30 * day).length;
    const prevMonth = shipments.filter((r) => {
      const t = new Date(r.created_at).getTime();
      return t >= now - 60 * day && t < now - 30 * day;
    }).length;

    const deltaPct = prevMonth > 0 ? Math.round(((thisMonth - prevMonth) / prevMonth) * 100) : null;

    return {
      total,
      inTransit,
      delivered,
      deltaPct,
      newThisMonth: thisMonth,
      prevMonth,
      deliveredPct: total ? (delivered / total) * 100 : 0,
      transitPct: total ? (inTransit / total) * 100 : 0,
    };
  }, [data]);

  /* follow the globe pin and draw the thin leader line to the card */
  useEffect(() => {
    let raf = 0;
    let lastPaint = 0;

    const paint = () => {
      const path = pathRef.current;
      const card = cardRef.current;
      if (!path || !card) return;
      const pin = pinRef.current;
      if (!pin.visible) {
        path.style.opacity = '0';
        return;
      }
      const rect = card.getBoundingClientRect();
      const ax = rect.right - 14;
      const ay = rect.top + 22;
      const dx = Math.max(28, Math.abs(pin.x - ax) * 0.42);
      const dy = Math.max(24, Math.abs(ay - pin.y) * 0.35);
      path.setAttribute(
        'd',
        `M${pin.x.toFixed(1)},${pin.y.toFixed(1)} C${(pin.x - dx).toFixed(1)},${(pin.y + dy).toFixed(1)} ${(ax + dx * 0.55).toFixed(1)},${(ay - dy).toFixed(1)} ${ax.toFixed(1)},${ay.toFixed(1)}`
      );
      path.style.opacity = '1';
    };

    const onPin = (e: Event) => {
      const d = (e as CustomEvent).detail;
      pinRef.current = { x: Number(d?.x) || 0, y: Number(d?.y) || 0, visible: !!d?.visible };
      const now = performance.now();
      if (now - lastPaint > 30) {
        lastPaint = now;
        paint();
      }
    };

    const tick = () => {
      paint();
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('opsynta:pin-screen', onPin as EventListener);
    window.addEventListener('resize', paint);
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('opsynta:pin-screen', onPin as EventListener);
      window.removeEventListener('resize', paint);
      cancelAnimationFrame(raf);
    };
  }, []);

  if (model.total === 0) return null;

  const deltaPctText =
    model.deltaPct == null
      ? model.newThisMonth > 0
        ? 'NEW'
        : '0%'
      : `${model.deltaPct >= 0 ? '+' : ''}${model.deltaPct}%`;
  const deltaTailText =
    model.deltaPct == null
      ? model.newThisMonth > 0
        ? `· ${model.newThisMonth} this month`
        : 'vs. last month'
      : 'vs. last month';

  return (
    <>
      <svg className="pin-line" aria-hidden="true">
        <path ref={pathRef} />
      </svg>

      <div className="transit-callout" ref={cardRef}>
        <div className="callout-head">
          <i className="callout-dot" />
          <span>{t('shipmentsInWay')}</span>
          <span className="callout-info" title="Approved shipment records currently in transit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <line x1="12" y1="11" x2="12" y2="16" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </span>
        </div>

        <div className="callout-big">
          {model.inTransit} <span className="callout-sep">/</span> {model.total}
        </div>

        <div className={`callout-delta ${model.deltaPct != null && model.deltaPct < 0 ? 'callout-delta-down' : ''}`}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 4 3 14h6v6h6v-6h6z" />
          </svg>
          <span className="callout-delta-pct">{deltaPctText}</span>
          <span className="callout-delta-tail">{deltaTailText}</span>
        </div>
      </div>

      <div className="donut-rings">
        <DonutRing pct={model.deliveredPct} color="#FFB033" label="Delivered" />
        <DonutRing pct={model.transitPct} color="#93DC73" label="In the way" />
      </div>
    </>
  );
}
