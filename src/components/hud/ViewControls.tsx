/**
 * ViewControls — the reference dashboard's floating controls:
 *   • top-right: theme toggle (dark active) + 3D / 2D projection toggle
 *   • bottom-right: the compact circular zoom / reset cluster
 *   • bottom-left: the live centre coordinates readout
 *
 * Zoom / reset talk to whichever view is mounted (globe or flat map) through
 * the shared window events.
 */

import { useEffect, useState } from 'react';
import { useT } from '../../hooks/useLang';

export type ViewMode = '3d' | '2d';

export function ViewControls({ mode, onModeChange }: { mode: ViewMode; onModeChange: (m: ViewMode) => void }) {
  const [pov, setPov] = useState<{ lat: number; lng: number } | null>(null);

  /* live coordinates from whichever view is active */
  useEffect(() => {
    const onPov = (e: Event) => {
      const d = (e as CustomEvent).detail;
      if (d && typeof d.lat === 'number' && typeof d.lng === 'number') setPov({ lat: d.lat, lng: d.lng });
    };
    window.addEventListener('opsynta:pov', onPov);
    return () => window.removeEventListener('opsynta:pov', onPov);
  }, []);

  const t = useT();
  const zoom = (dir: 'in' | 'out') => window.dispatchEvent(new CustomEvent(`opsynta:zoom-${dir}`));
  const reset = () => window.dispatchEvent(new CustomEvent('opsynta:reset-view'));

  return (
    <>
      <div className="view-toggles">
        <div className="toggle-pill theme-toggle" role="group" aria-label={t('theme')}>
          <button className="toggle-btn active" title={t('darkTheme')} aria-pressed="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.6 6.6 0 0 0 9.8 9.8z" />
            </svg>
          </button>
          <button className="toggle-btn" title={t('lightThemeUnavailable')} aria-pressed="false" disabled>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          </button>
        </div>

        <div className="toggle-pill seg-toggle" role="tablist" aria-label={t('projectionMode')}>
          <button
            className={`toggle-btn ${mode === '3d' ? 'active' : ''}`}
            role="tab"
            aria-selected={mode === '3d'}
            onClick={() => onModeChange('3d')}
            title={t('globe3d')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18" />
              <path d="M12 3a14 14 0 0 1 3.7 9A14 14 0 0 1 12 21a14 14 0 0 1-3.7-9A14 14 0 0 1 12 3z" />
            </svg>
            <span>3D</span>
          </button>
          <button
            className={`toggle-btn ${mode === '2d' ? 'active' : ''}`}
            role="tab"
            aria-selected={mode === '2d'}
            onClick={() => onModeChange('2d')}
            title={t('flat2d')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
              <path d="M2.5 9.5h19" />
              <path d="M7 5v14" opacity="0.45" />
              <path d="M17 5v14" opacity="0.45" />
            </svg>
            <span>2D</span>
          </button>
        </div>
      </div>

      <div className="coords-readout" title={t('mapCentre')}>
        X: {pov ? pov.lat.toFixed(4) : '—'} &nbsp; Y: {pov ? pov.lng.toFixed(4) : '—'}
      </div>

      <div className="zoom-cluster">
        <button className="zoom-btn" onClick={() => zoom('in')} title={t('zoomIn')} aria-label={t('zoomIn')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
        <button className="zoom-btn" onClick={() => zoom('out')} title={t('zoomOut')} aria-label={t('zoomOut')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
        <button className="zoom-btn zoom-reset" onClick={reset} title={t('resetView')} aria-label={t('resetView')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v4l2.6 1.8" />
          </svg>
        </button>
      </div>
    </>
  );
}
