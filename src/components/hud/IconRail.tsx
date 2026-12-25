/**
 * IconRail — the solid slate navigation rail from the reference dashboard.
 * The active destination sits inside a white circular pill; the remaining
 * icons are thin-stroke outline glyphs. Every button is wired to a real
 * feature: view reset, records, intelligence input, sound, data import/export.
 */

import { useRef } from 'react';
import { useT } from '../../hooks/useLang';
import { store } from '../../services/store';
import { sound } from '../../audio/sound';

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

function RailButton({
  active,
  title,
  onClick,
  children,
  dot,
}: {
  active?: boolean;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
  dot?: boolean;
}) {
  return (
    <button className={`rail-btn ${active ? 'active' : ''}`} title={title} aria-label={title} onClick={onClick}>
      <span className="rail-ico">{children}</span>
      {dot && <i className="rail-dot" />}
    </button>
  );
}

export function IconRail({
  soundOn,
  onToggleSound,
  onOpenRecords,
  onOpenRates,
  onOpenCompanies,
  onOpenFertilizer,
  onOpenRouter,
  onOpenInput,
  onNotify,
}: {
  soundOn: boolean;
  onToggleSound: () => void;
  onOpenRecords: () => void;
  onOpenRates: () => void;
  onOpenCompanies: () => void;
  onOpenFertilizer: () => void;
  onOpenRouter: (tab: 'dispatch' | 'shipments') => void;
  onOpenInput: () => void;
  onNotify: (msg: string, kind?: 'ok' | 'warn' | 'err') => void;
}) {
  const t = useT();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const doExport = () => {
    const json = store.exportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `opsynta-globe-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    onNotify(t('dataExported'), 'ok');
  };

  const doImport = async () => {
    const input = fileRef.current;
    if (!input?.files?.length) return;
    const file = input.files[0];
    const text = await file.text();
    const res = store.importJSON(text);
    onNotify(res.message, res.ok ? 'ok' : 'err');
    input.value = '';
  };

  return (
    <nav className="icon-rail" aria-label={t('navGlobal')}>
      {/* brand mark */}
      <div className="rail-brand" title={t('brandTitle')} aria-label={t('brand')}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
          <circle cx="12" cy="12" r="7.2" />
          <ellipse cx="12" cy="12" rx="10.4" ry="4.1" transform="rotate(-28 12 12)" />
          <circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none" />
        </svg>
      </div>

      <div className="rail-stack">
        <RailButton
          active
          title={t('navGlobal')}
          onClick={() => {
            sound.play('ui');
            window.dispatchEvent(new CustomEvent('opsynta:reset-view'));
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9.6" fill="currentColor" />
            <path
              d="M6.9 5.7c1.5.2 2.2 1.2 3.3 1.6 1 .4 1.2 1.5.5 2.4-.7.9-.2 1.7.7 2.2 1 .5 1.1 1.6.3 2.4-.9.9-.4 1.9.4 2.6l-1.5 2.1A9.6 9.6 0 0 1 6.9 5.7z"
              fill="#23273a"
            />
            <path
              d="M15.4 4.1c1.5.7 2.8 2.1 3.6 3.8-.9.4-2 .2-2.9-.3-.9-.5-1.8-.2-2.1.6-.3.8-1.3.9-1.7.2-.4-.8.1-1.6.2-2.5.1-.9.9-2.1 2.9-1.8z"
              fill="#23273a"
            />
          </svg>
        </RailButton>

        <RailButton title={t('navRecords')} onClick={onOpenRecords} dot>
          <svg viewBox="0 0 24 24" {...stroke}>
            <path d="M21 8l-9-5-9 5 9 5 9-5z" />
            <path d="M3 8v8l9 5 9-5V8" />
            <path d="M12 13v8" />
          </svg>
        </RailButton>

        <RailButton title={t('navRates')} onClick={onOpenRates}>
          <svg viewBox="0 0 24 24" {...stroke}>
            <line x1="4" y1="20" x2="20" y2="20" />
            <rect x="6" y="12" width="3" height="6" rx="0.6" />
            <rect x="11" y="8" width="3" height="10" rx="0.6" />
            <rect x="16" y="4" width="3" height="14" rx="0.6" />
          </svg>
        </RailButton>

        <RailButton title={t('navCompanies')} onClick={onOpenCompanies}>
          <svg viewBox="0 0 24 24" {...stroke}>
            <path d="M4 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16" />
            <path d="M14 9h5a1 1 0 0 1 1 1v11" />
            <line x1="2" y1="21" x2="22" y2="21" />
            <line x1="7" y1="8" x2="10" y2="8" />
            <line x1="7" y1="12" x2="10" y2="12" />
            <line x1="7" y1="16" x2="10" y2="16" />
            <line x1="17" y1="13" x2="18" y2="13" />
            <line x1="17" y1="17" x2="18" y2="17" />
          </svg>
        </RailButton>

        <RailButton title={t('navFertilizer')} onClick={onOpenFertilizer}>
          <svg viewBox="0 0 24 24" {...stroke}>
            <path d="M11 20A7 7 0 0 1 4 13c0-5 4-9 16-9 0 12-4 16-9 16z" />
            <path d="M4 21c3-6 7-9 13-11" />
          </svg>
        </RailButton>

        <RailButton title={t('navDispatch')} onClick={() => onOpenRouter('dispatch')}>
          <svg viewBox="0 0 24 24" {...stroke}>
            <path d="M4 7h13M13 3l4 4-4 4" />
            <path d="M20 17H7M11 13l-4 4 4 4" />
          </svg>
        </RailButton>

        <RailButton title={t('navShipments')} onClick={() => onOpenRouter('shipments')}>
          <svg viewBox="0 0 24 24" {...stroke}>
            <rect x="3" y="7" width="18" height="10" rx="1.5" />
            <path d="M3 11h18M8 7v10M16 7v10" />
          </svg>
        </RailButton>

        <RailButton title={t('navInput')} onClick={onOpenInput}>
          <svg viewBox="0 0 24 24" {...stroke}>
            <circle cx="12" cy="12" r="9" />
            <line x1="12" y1="8" x2="12" y2="16" />
            <line x1="8" y1="12" x2="16" y2="12" />
          </svg>
        </RailButton>
      </div>

      <div className="rail-stack rail-stack-bottom">
        <RailButton
          title={soundOn ? `${t('soundLabel')}: ${t('soundOn')}` : `${t('soundLabel')}: ${t('soundOff')}`}
          onClick={onToggleSound}
        >
          {soundOn ? (
            <svg viewBox="0 0 24 24" {...stroke}>
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" {...stroke}>
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          )}
        </RailButton>

        <RailButton title={t('navExport')} onClick={doExport}>
          <svg viewBox="0 0 24 24" {...stroke}>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
        </RailButton>

        <RailButton title={t('navImport')} onClick={() => fileRef.current?.click()}>
          <svg viewBox="0 0 24 24" {...stroke}>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </RailButton>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={doImport} />
      </div>
    </nav>
  );
}
