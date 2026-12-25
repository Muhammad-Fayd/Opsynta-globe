/**
 * Header — the top bar of the reference dashboard:
 * back button + page title + breadcrumb on the left, a pill search and the
 * combined KPI pills in the centre, the PREMIUM badge and the operator avatar
 * (with a working dropdown) on the right.
 *
 * Every number is derived from the live store; the avatar menu wires the
 * existing records / input / sound / import / export actions.
 */

import { useEffect, useRef, useState } from 'react';
import { useT, useLang } from '../../hooks/useLang';
import { toggleLang } from '../../i18n';
import { SEARCH_KIND_LABEL, searchOpsynta, type SearchHit } from '../../services/globalSearch';
import { store } from '../../services/store';
import { frameMeter } from '../../services/frameMeter';

function ShipIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 17.5 12 21l9-3.5" />
      <path d="M5 15.5V11l7-3 7 3v4.5" />
      <path d="M12 8V4" />
      <path d="M9 4h6" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

export function Header({
  onNotify,
  onOpenRecords,
  onOpenInput,
  onSearchHit,
  soundOn,
  onToggleSound,
}: {
  onNotify: (msg: string, kind?: 'ok' | 'warn' | 'err') => void;
  onOpenRecords: () => void;
  onOpenInput: () => void;
  onSearchHit: (hit: SearchHit) => void;
  soundOn: boolean;
  onToggleSound: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const [frameMs, setFrameMs] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [activeHit, setActiveHit] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [shipments, setShipments] = useState(0);
  const [alerts, setAlerts] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLDivElement | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  /* real frame-time — surfaced in the breadcrumb status */
  useEffect(() => frameMeter.subscribe((ms) => setFrameMs(ms)), []);

  /* KPI pills follow the store */
  useEffect(() => {
    const sync = () => {
      const k = store.kpis();
      setShipments(k.shipments);
      setAlerts(k.alerts);
    };
    sync();
    return store.subscribe(sync);
  }, []);

  /* close menus on outside click / Escape */
  useEffect(() => {
    if (!menuOpen && !dropdownOpen) return;
    const onDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setDropdownOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setDropdownOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen, dropdownOpen]);

  /* live suggestions follow the input */
  useEffect(() => {
    const found = searchOpsynta(query);
    setHits(found);
    setActiveHit(0);
  }, [query]);

  const chooseHit = (hit: SearchHit) => {
    onSearchHit(hit);
    setQuery('');
    setHits([]);
    setDropdownOpen(false);
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    if (hits.length > 0) {
      chooseHit(hits[Math.min(activeHit, hits.length - 1)]);
      return;
    }
    onNotify(t('noGlobalMatch'), 'warn');
  };

  const goHome = () => {
    window.dispatchEvent(new Event('opsynta:reset-view'));
    onNotify(t('viewReset'), 'ok');
  };

  const doExport = () => {
    const json = store.exportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `opsynta-globe-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMenuOpen(false);
    onNotify(t('dataExported'), 'ok');
  };

  const doImport = async (file?: File) => {
    if (!file) return;
    const text = await file.text();
    const res = store.importJSON(text);
    onNotify(res.message, res.ok ? 'ok' : 'err');
    if (importRef.current) importRef.current.value = '';
  };

  const menuAction = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  const kindLabels: Record<SearchHit['kind'], string> = {
    location: t('kindLocation'),
    record: t('kindRecord'),
    company: t('kindCompany'),
    fertilizer: t('kindFertilizer'),
    supplier: t('kindSupplier'),
  };

  return (
    <header className="hud-header">
      <div className="header-left">
        <div className="header-brand" title={t('brandTitle')} aria-label={t('brand')}>
          <span className="brand-dot" aria-hidden="true" />
          <span className="brand-word">{t('brand')}</span>
        </div>
        <span className="header-sep" aria-hidden="true" />

        <button className="back-btn" onClick={goHome} title={t('backGlobal')} aria-label={t('backGlobal')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5" />
            <path d="m11 18-6-6 6-6" />
          </svg>
        </button>

        <div className="header-title">
          <h1>{t('globalView')}</h1>
          <div className="breadcrumb">
            <span>{t('crumbMap')}</span>
            <i>/</i>
            <span>{t('globalView')}</span>
            <i>/</i>
            <span className="crumb-active" title={frameMs == null ? t('liveStatus') : `Measured frame time: ${frameMs.toFixed(0)} ms`}>
              <em className="crumb-dot" />
              {t('crumbStatus')}
            </span>
          </div>
        </div>
      </div>

      <div className="header-center">
        <div className="search-wrap" ref={searchRef}>
          <form className="search-bar" onSubmit={submitSearch}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setDropdownOpen(true);
              }}
              onFocus={() => setDropdownOpen(true)}
              onKeyDown={(e) => {
                if (!hits.length) return;
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setDropdownOpen(true);
                  setActiveHit((i) => (i + 1) % hits.length);
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setActiveHit((i) => (i - 1 + hits.length) % hits.length);
                }
              }}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchAria')}
              role="combobox"
              aria-expanded={dropdownOpen && hits.length > 0}
              aria-controls="opsynta-search-results"
              autoComplete="off"
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                onClick={() => {
                  setQuery('');
                  setHits([]);
                  setDropdownOpen(false);
                }}
                aria-label={t('clearSearch')}
              >
                ×
              </button>
            )}
          </form>

          {dropdownOpen && query.trim().length >= 2 && (
            <div className="search-results" id="opsynta-search-results" role="listbox">
              {hits.length === 0 ? (
                <div className="search-empty">{t('noSearchMatch', { q: query.trim() })}</div>
              ) : (
                hits.map((hit, i) => (
                  <button
                    type="button"
                    role="option"
                    aria-selected={i === activeHit}
                    className={`search-hit ${i === activeHit ? 'active' : ''}`}
                    key={hit.id}
                    onMouseEnter={() => setActiveHit(i)}
                    onClick={() => chooseHit(hit)}
                  >
                    <span className="search-hit-kind">{kindLabels[hit.kind] ?? SEARCH_KIND_LABEL[hit.kind]}</span>
                    <span className="search-hit-title">{hit.title}</span>
                    <span className="search-hit-sub">{hit.subtitle}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="kpi-pills">
          <div className="kpi-pill kpi-pill-blue" title={t('shipments')}>
            <ShipIcon />
            <span className="kpi-k">{t('shipments')}</span>
            <span className="kpi-v">{shipments}</span>
          </div>
          <div className="kpi-pill kpi-pill-amber" title={t('alerts')}>
            <AlertIcon />
            <span className="kpi-k">{t('alerts')}</span>
            <span className="kpi-v">{alerts}</span>
          </div>
        </div>
      </div>

      <div className="header-right">
        <button
          className="lang-toggle"
          onClick={() => toggleLang()}
          title={lang === 'en' ? t('switchToAr') : t('switchToEn')}
          aria-label={lang === 'en' ? t('switchToAr') : t('switchToEn')}
        >
          {lang === 'en' ? 'عربي' : 'EN'}
        </button>

        <button
          className="premium-pill"
          title={t('premium')}
          onClick={() => onNotify(t('premiumHint'), 'ok')}
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="m12 2 2.6 6.3L21 11l-6.4 2.7L12 20l-2.6-6.3L3 11l6.4-2.7z" />
          </svg>
          <span>{t('premium')}</span>
        </button>

        <div className="avatar-wrap" ref={menuRef}>
          <button
            className={`avatar-chip ${menuOpen ? 'open' : ''}`}
            onClick={() => setMenuOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            title={t('operatorMenu')}
          >
            <span className="avatar-face">OT</span>
            <span className="avatar-name">{t('opsTeam')}</span>
            <svg className="avatar-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {menuOpen && (
            <div className="avatar-menu" role="menu">
              <div className="avatar-menu-head">
                <span className="avatar-face">OT</span>
                <div>
                  <b>{t('opsTeam')}</b>
                  <small>{t('localOperator')}</small>
                </div>
              </div>
              <button role="menuitem" onClick={() => menuAction(onOpenRecords)}>{t('recordsPanel')}</button>
              <button role="menuitem" onClick={() => menuAction(onOpenInput)}>{t('addIntelligence')}</button>
              <button role="menuitem" onClick={() => menuAction(onToggleSound)}>
                {t('soundLabel')}: {soundOn ? t('soundOn') : t('soundOff')}
              </button>
              <button role="menuitem" onClick={() => menuAction(() => toggleLang())}>
                {t('language')}: {lang === 'en' ? 'العربية' : 'English'}
              </button>
              <button role="menuitem" onClick={doExport}>{t('exportData')}</button>
              <button role="menuitem" onClick={() => menuAction(() => importRef.current?.click())}>{t('importData')}</button>
              <p className="avatar-menu-note">{t('langNote')}</p>
              <input
                ref={importRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => void doImport(e.target.files?.[0])}
              />
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
