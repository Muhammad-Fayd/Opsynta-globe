/**
 * FlatMap — the 2D equirectangular view behind the 3D/2D segmented control.
 *
 * Renders the same night-lights texture as a flat 2:1 world map, with the
 * store's markers and POL→POD arcs positioned by pure lat/lng math. Supports
 * drag-pan, wheel zoom and the shared zoom / reset / focus-location window
 * events, reports its center coordinates through 'opsynta:pov', and opens
 * the same port / event popups as the 3D globe on marker click.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MarkerView, RouteView } from '../types';
import { store } from '../services/store';
import { sound } from '../audio/sound';
import { useAppData } from '../hooks/useStore';
import { deviceProfile } from '../services/deviceProfile';
import { PortPopup } from './popups/PortPopup';
import { EventPopup } from './popups/EventPopup';
import { PartnerPopup } from './popups/PartnerPopup';
import { routerStore } from '../router/store';
import { useRouterData } from '../hooks/useRouter';

type PopupState =
  | { kind: 'port'; x: number; y: number; locationId: string; label: string }
  | { kind: 'event'; x: number; y: number; recordId: string }
  | { kind: 'partner'; x: number; y: number; partnerKey: string }
  | null;

const TEXTURES = {
  mobile: '/textures/mobile/earth-night.webp',
  full: '/textures/earth-night.jpg',
} as const;

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function shortLabel(label: string): string {
  const cleaned = label
    .replace(/\s*\(demo\)/i, '')
    .replace(/\s*—.*$/, '')
    .replace(/\s*(international|intercontinental)\b/ig, '')
    .replace(/\s*airport\b/ig, '')
    .replace(/\s+port$/i, '')
    .replace(/\s*\(.*\)\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.toUpperCase();
}

export function FlatMap() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; tx: number; ty: number }>({
    active: false,
    startX: 0,
    startY: 0,
    tx: 0,
    ty: 0,
  });
  const viewRef = useRef({ tx: 0, ty: 0, z: 1 });
  const povTimer = useRef(0);

  const [popup, setPopup] = useState<PopupState>(null);
  const [sizeTick, setSizeTick] = useState(0);

  const data = useAppData();
  const routerData = useRouterData();
  const markers = useMemo(() => [...store.markerViews(), ...routerStore.partnerMarkers()], [data, routerData]);
  const routes = useMemo(() => [...store.routeViews(), ...routerStore.legRouteViews()], [data, routerData]);
  const texture = deviceProfile.profile.textureDir ? TEXTURES.mobile : TEXTURES.full;

  /* Primary lane for the transit callout — same pick as the 3D globe. */
  const callout = useMemo(() => {
    const dests = markers.filter((m) => m.kind === 'destination');
    if (!dests.length) return null;
    const score = (m: MarkerView) =>
      Math.hypot(m.latitude - 15, ((m.longitude + 72 + 540) % 360) - 180);
    return [...dests].sort((a, b) => score(a) - score(b))[0];
  }, [markers]);
  const calloutRef = useRef<{ latitude: number; longitude: number } | null>(null);
  useEffect(() => {
    calloutRef.current = callout ? { latitude: callout.latitude, longitude: callout.longitude } : null;
  }, [callout]);

  /* keep the projected world in sync with the viewport (resize coalesced) */
  useEffect(() => {
    let raf = 0;
    const onResize = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        setSizeTick((t) => t + 1);
      });
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  void sizeTick;

  /* world size follows the container height (equirect 2:1) */
  const dims = useCallback(() => {
    const el = containerRef.current;
    const h = el?.clientHeight ?? 800;
    const w = el?.clientWidth ?? 1200;
    return { W: h * 2, H: h, cw: w, ch: h };
  }, []);

  const project = useCallback(
    (lat: number, lng: number) => {
      const { W, H } = dims();
      return { x: ((lng + 180) / 360) * W, y: ((90 - lat) / 180) * H };
    },
    [dims]
  );

  const applyTransform = useCallback(() => {
    const { z, tx, ty } = viewRef.current;
    if (worldRef.current) {
      worldRef.current.style.transition = '';
      worldRef.current.style.transform = `translate(${tx}px, ${ty}px) scale(${z})`;
    }
    /* report the map center as POV */
    window.clearTimeout(povTimer.current);
    povTimer.current = window.setTimeout(() => {
      const { W, H } = dims();
      const wx = W / 2 - viewRef.current.tx / viewRef.current.z;
      const wy = H / 2 - viewRef.current.ty / viewRef.current.z;
      window.dispatchEvent(
        new CustomEvent('opsynta:pov', { detail: { lat: 90 - (wy / H) * 180, lng: (wx / W) * 360 - 180 } })
      );
    }, 140);

    /* broadcast the callout pin's screen position for the leader line */
    const c = calloutRef.current;
    if (c) {
      const { W, H, cw, ch } = dims();
      const p = project(c.latitude, c.longitude);
      const x = cw / 2 + viewRef.current.tx + (p.x - W / 2) * viewRef.current.z;
      const y = ch / 2 + viewRef.current.ty + (p.y - H / 2) * viewRef.current.z;
      window.dispatchEvent(new CustomEvent('opsynta:pin-screen', { detail: { x, y, visible: true } }));
    } else {
      window.dispatchEvent(new CustomEvent('opsynta:pin-screen', { detail: { visible: false } }));
    }
  }, [dims, project]);

  /* rAF-throttle transform updates: drag moves fire many events per frame. */
  const transformRaf = useRef(0);
  const scheduleTransform = useCallback(() => {
    if (transformRaf.current) return;
    transformRaf.current = requestAnimationFrame(() => {
      transformRaf.current = 0;
      applyTransform();
    });
  }, [applyTransform]);

  /**
   * Opening view: if the whole world fits (wide screens) keep it centred;
   * on narrow screens centre on the primary lane pin so the opening 2D view
   * frames the same region as the 3D globe instead of empty ocean.
   */
  const homeView = useCallback(() => {
    const { W, H, cw } = dims();
    const visibleSpan = (cw / W) * 360;
    if (visibleSpan >= 200) return { tx: 0, ty: 0, z: 1 };
    const c = calloutRef.current ?? { latitude: 15, longitude: -72 };
    const p = project(c.latitude, c.longitude);
    /* Zoom just enough that the map still covers the viewport top-to-bottom
       while the focus point sits in the centre (no visible map edges). */
    const ch = dims().ch;
    const z = Math.max(1, ch / (2 * Math.max(p.y, 1)), ch / (2 * Math.max(H - p.y, 1)));
    return { tx: z * (W / 2 - p.x), ty: z * (H / 2 - p.y), z };
  }, [dims, project]);

  /* place the world at the home view on mount */
  useEffect(() => {
    viewRef.current = homeView();
    applyTransform();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* keep the pin line in sync on mount, data change and unmount */
  useEffect(() => {
    applyTransform();
    return () => {
      window.clearTimeout(povTimer.current);
      window.dispatchEvent(new CustomEvent('opsynta:pin-screen', { detail: { visible: false } }));
    };
  }, [applyTransform, callout, data]);

  /* ------------------------- pan / zoom interactions ----------------------- */

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onDown = (e: PointerEvent) => {
      dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, tx: viewRef.current.tx, ty: viewRef.current.ty };
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d.active) return;
      viewRef.current.tx = d.tx + (e.clientX - d.startX);
      viewRef.current.ty = d.ty + (e.clientY - d.startY);
      scheduleTransform();
    };
    const onUp = () => (dragRef.current.active = false);

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15);
    };

    const zoomBy = (factor: number) => {
      const v = viewRef.current;
      v.z = Math.min(6, Math.max(0.8, v.z * factor));
      applyTransform();
    };

    const onZoomIn = () => zoomBy(1.3);
    const onZoomOut = () => zoomBy(1 / 1.3);
    const onReset = () => {
      viewRef.current = homeView();
      applyTransform();
    };

    const onFocus = (e: Event) => {
      const d = (e as CustomEvent).detail;
      if (typeof d?.lat !== 'number' || typeof d?.lng !== 'number') return;
      const { W, H } = dims();
      const p = project(d.lat, d.lng);
      const z = Math.max(viewRef.current.z, 1.8);
      viewRef.current = { tx: -(p.x - W / 2) * z, ty: -(p.y - H / 2) * z, z };
      if (worldRef.current) {
        worldRef.current.style.transition = 'transform 800ms cubic-bezier(0.22, 0.9, 0.32, 1)';
        worldRef.current.style.transform = `translate(${viewRef.current.tx}px, ${viewRef.current.ty}px) scale(${z})`;
      }
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('opsynta:zoom-in', onZoomIn);
    window.addEventListener('opsynta:zoom-out', onZoomOut);
    window.addEventListener('opsynta:reset-view', onReset);
    window.addEventListener('opsynta:focus-location', onFocus);
    return () => {
      if (transformRaf.current) cancelAnimationFrame(transformRaf.current);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('opsynta:zoom-in', onZoomIn);
      window.removeEventListener('opsynta:zoom-out', onZoomOut);
      window.removeEventListener('opsynta:reset-view', onReset);
      window.removeEventListener('opsynta:focus-location', onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homeView, applyTransform, dims, project]);

  /* close the popup whenever the view moves */
  useEffect(() => setPopup(null), [data]);

  const openMarker = (m: MarkerView, e: React.MouseEvent) => {
    e.stopPropagation();
    sound.play(m.kind === 'alert' ? 'alert' : 'port');
    if (m.kind === 'partner') {
      setPopup({ kind: 'partner', x: e.clientX, y: e.clientY, partnerKey: m.partnerKey ?? '' });
    } else if (m.kind === 'destination' || m.kind === 'info') {
      setPopup({ kind: 'port', x: e.clientX, y: e.clientY, locationId: m.id.replace(/^(dest-|info-)/, ''), label: m.label });
    } else {
      setPopup({ kind: 'event', x: e.clientX, y: e.clientY, recordId: m.recordIds[0] });
    }
  };

  return (
    <div
      className="flat-map"
      ref={containerRef}
      onPointerDown={(e) => {
        /* clicks on the map itself close an open popup */
        if (popup) setPopup(null);
        e.stopPropagation();
      }}
    >
      <div
        className="flat-world"
        ref={worldRef}
        style={{ width: dims().W, height: dims().H, marginLeft: -dims().W / 2, marginTop: -dims().H / 2 }}
      >
        <div className="flat-texture" style={{ backgroundImage: `url(${texture})` }} />
        <svg
          className="flat-arcs"
          viewBox={`0 0 ${dims().W} ${dims().H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ width: dims().W, height: dims().H }}
        >
          {routes.map((r: RouteView) => {
            const a = project(r.startLat, r.startLng);
            const b = project(r.endLat, r.endLng);
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy);
            /* lift the curve perpendicular to the chord, toward the pole */
            const lift = Math.min(dist * 0.22, 220);
            const cx = mx - (dy / (dist || 1)) * lift;
            const cy = my + (dx / (dist || 1)) * lift - lift * 0.35;
            const color =
              r.kind === 'leg' && r.status === 'AT_RISK'
                ? 'rgba(255, 176, 51, 0.9)'
                : r.kind === 'leg' && (r.status === 'PROPOSED' || r.status === 'AWAITING_PARTY_CONFIRMATION')
                  ? 'rgba(138, 143, 163, 0.8)'
                  : r.kind === 'leg' && r.status === 'COMPLETED'
                    ? 'rgba(147, 220, 115, 0.75)'
                    : r.mode === 'air'
                      ? 'rgba(253, 224, 71, 0.85)'
                      : 'rgba(91, 115, 248, 0.85)';
            return (
              <path
                key={r.id}
                d={`M${a.x},${a.y} Q${cx},${cy} ${b.x},${b.y}`}
                stroke={color}
                strokeWidth={1.6}
                fill="none"
                className="flat-arc"
              />
            );
          })}
          {routes.map((r: RouteView) => {
            const a = project(r.startLat, r.startLng);
            const b = project(r.endLat, r.endLng);
            return (
              <g key={`ep-${r.id}`}>
                <circle cx={a.x} cy={a.y} r={3.5} fill="#ffffff" opacity={0.85} />
                <circle cx={b.x} cy={b.y} r={4.5} fill="#FDE047" />
                <circle cx={b.x} cy={b.y} r={9} fill="none" stroke="rgba(253, 224, 71, 0.35)" strokeWidth={1} />
              </g>
            );
          })}
        </svg>

        {callout && (() => {
          const p = project(callout.latitude, callout.longitude);
          return (
            <div
              className="marker marker-callout"
              style={{ left: p.x, top: p.y }}
              title={`${callout.label} — primary lane`}
            >
              <span className="pin-halo" />
              <span className="pin-core" />
            </div>
          );
        })()}

        {markers.map((m) => {
          const p = project(m.latitude, m.longitude);
          return (
            <div
              key={m.id}
              className={`marker marker-${m.kind}`}
              style={{ left: p.x, top: p.y }}
              onClick={(e) => openMarker(m, e)}
            >
              {m.kind === 'alert' ? (
                <>
                  <span className="marker-x">
                    <i />
                    <i />
                  </span>
                  <span className="marker-label">{escapeHtml(shortLabel(m.label))}</span>
                </>
              ) : (
                <>
                  <span className="marker-dot" />
                  <span className="marker-label">
                    {escapeHtml(shortLabel(m.label))}
                    {m.kind === 'destination' && m.recordIds.length > 1 ? <i className="count">{m.recordIds.length}</i> : null}
                  </span>
                </>
              )}
            </div>
          );
        })}
      </div>

      {popup && (
        <div className="popup-host popup-open flat-popup" style={{ left: Math.min(popup.x + 18, window.innerWidth - 340), top: Math.max(12, popup.y - 40) }}>
          {popup.kind === 'port' ? (
            <PortPopup locationId={popup.locationId} label={popup.label} />
          ) : popup.kind === 'partner' ? (
            <PartnerPopup partnerKey={popup.partnerKey} />
          ) : (
            <EventPopup recordId={popup.recordId} />
          )}
        </div>
      )}
    </div>
  );
}
