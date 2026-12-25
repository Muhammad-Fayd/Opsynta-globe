/**
 * App shell — composes the view (3D globe or 2D flat map), the icon rail,
 * the HUD (header, stat column, activities panel, view controls), the
 * intelligence input panel, the records panel and toasts.
 * Owns cross-cutting UI state only (view mode, sound, notifications, undo);
 * all logistics data flows through the store.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GlobeView } from './components/GlobeView';
import { FlatMap } from './components/FlatMap';
import { IconRail } from './components/hud/IconRail';
import { Header } from './components/hud/Header';
import { StatColumn } from './components/hud/StatColumn';
import { ActivitiesPanel } from './components/hud/ActivitiesPanel';
import { Legend } from './components/hud/Legend';
import { ViewControls, type ViewMode } from './components/hud/ViewControls';
import { TransitFloat } from './components/hud/TransitFloat';
import { CommandBar } from './components/hud/CommandBar';
import { QuickInput } from './components/input/QuickInput';
import { RecordsPanel } from './components/records/RecordsPanel';
import { RatesPanel } from './components/rates/RatesPanel';
import { CompaniesPanel } from './components/companies/CompaniesPanel';
import { FertilizerPanel } from './components/fertilizer/FertilizerPanel';
import { RouterPanel, type RouterTab } from './components/router/RouterPanel';
import { sound } from './audio/sound';
import { useT } from './hooks/useLang';
import type { SearchHit } from './services/globalSearch';
import { store } from './services/store';
import { useUndoStack } from './hooks/useStore';

interface Notice {
  id: number;
  msg: string;
  kind: 'ok' | 'warn' | 'err';
}

export default function App() {
  const t = useT();
  const [soundOn, setSoundOn] = useState(sound.enabled);
  const [mode, setMode] = useState<ViewMode>('3d');
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [ratesOpen, setRatesOpen] = useState(false);
  const [companiesOpen, setCompaniesOpen] = useState(false);
  const [fertilizerOpen, setFertilizerOpen] = useState(false);
  const [routerOpen, setRouterOpen] = useState(false);
  const [routerTab, setRouterTab] = useState<RouterTab>('requests');
  const [recordsFilter, setRecordsFilter] = useState<string>('all');
  const [focusRecordId, setFocusRecordId] = useState<string | undefined>(undefined);
  const [panelQuery, setPanelQuery] = useState('');
  const [fertHighlight, setFertHighlight] = useState<string | undefined>(undefined);
  const [notices, setNotices] = useState<Notice[]>([]);
  const undoStack = useUndoStack();
  const noticeSeq = useRef(0);
  const undoToastTimers = useRef<Map<string, number>>(new Map());

  const notify = useCallback((msg: string, kind: 'ok' | 'warn' | 'err' = 'ok') => {
    const id = ++noticeSeq.current;
    setNotices((prev) => [...prev.slice(-3), { id, msg, kind }]);
    window.setTimeout(() => setNotices((prev) => prev.filter((n) => n.id !== id)), 5200);
  }, []);

  /* unlock audio on the first real gesture (no autoplay before interaction) */
  useEffect(() => {
    const unlock = () => sound.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    sound.setEnabled(next);
    setSoundOn(next);
    if (next) sound.play('ui');
    notify(next ? 'Interaction sounds enabled.' : 'Interaction sounds muted.', 'ok');
  };

  /* shared actions */
  const openInput = useCallback(() => {
    window.dispatchEvent(new CustomEvent('opsynta:open-input'));
  }, []);

  const openRecords = useCallback(() => {
    setRecordsFilter('all');
    setFocusRecordId(undefined);
    setRecordsOpen(true);
  }, []);

  const openRates = useCallback(() => {
    setRatesOpen(true);
  }, []);

  const openCompanies = useCallback(() => {
    setCompaniesOpen(true);
  }, []);

  const openFertilizer = useCallback(() => {
    setFertilizerOpen(true);
  }, []);

  const openRouter = useCallback((tab: RouterTab) => {
    setRouterTab(tab);
    setRouterOpen(true);
  }, []);

  const openRecord = useCallback((recordId: string) => {
    setRecordsFilter('all');
    setFocusRecordId(recordId);
    setRecordsOpen(true);
  }, []);

  /* global header search results */
  const handleSearchHit = useCallback((hit: SearchHit) => {
    if (hit.target === 'globe' && hit.location) {
      window.dispatchEvent(
        new CustomEvent('opsynta:focus-location', {
          detail: { lat: hit.location.lat, lng: hit.location.lng, label: hit.location.name },
        })
      );
      notify(`${t('focusingOn')} ${hit.location.name}.`, 'ok');
      return;
    }
    if (hit.target === 'records') {
      setRecordsFilter('all');
      setFocusRecordId(hit.recordId);
      setRecordsOpen(true);
      return;
    }
    if (hit.target === 'rates') {
      setPanelQuery(hit.filterQuery ?? '');
      setRatesOpen(true);
      return;
    }
    if (hit.target === 'companies') {
      setPanelQuery(hit.filterQuery ?? '');
      setCompaniesOpen(true);
      return;
    }
    setPanelQuery('');
    setFertHighlight(hit.title);
    setFertilizerOpen(true);
  }, [notify, t]);

  /* command-bar UI actions */
  const handleUiAction = useCallback((ui: { openRecords?: boolean; filter?: string; focusRecordId?: string; openRates?: boolean; openCompanies?: boolean; openFertilizer?: boolean }) => {
    if (ui.openRates) {
      setRatesOpen(true);
    }
    if (ui.openCompanies) {
      setCompaniesOpen(true);
    }
    if (ui.openFertilizer) {
      setFertilizerOpen(true);
    }
    if (ui.openRecords) {
      setRecordsFilter(ui.filter ?? 'all');
      setFocusRecordId(ui.focusRecordId);
      setRecordsOpen(true);
    }
  }, []);

  /* undo toast: show the latest action with a short undo window */
  const topUndo = undoStack[0];
  useEffect(() => {
    if (!topUndo) return;
    notify(`${topUndo.description} — undo available below.`, 'ok');
    const key = topUndo.description;
    if (!undoToastTimers.current.has(key)) {
      const timer = window.setTimeout(() => undoToastTimers.current.delete(key), 8000);
      undoToastTimers.current.set(key, timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [undoStack.length]);

  return (
    <div className="app-shell">
      <IconRail
        soundOn={soundOn}
        onToggleSound={toggleSound}
        onOpenRecords={openRecords}
        onOpenRates={openRates}
        onOpenCompanies={openCompanies}
        onOpenFertilizer={openFertilizer}
        onOpenRouter={openRouter}
        onOpenInput={openInput}
        onNotify={notify}
      />

      {mode === '3d' ? <GlobeView /> : <FlatMap />}

      <div className="hud">
        <Header
          onNotify={notify}
          onOpenRecords={openRecords}
          onOpenInput={openInput}
          onSearchHit={handleSearchHit}
          soundOn={soundOn}
          onToggleSound={toggleSound}
        />

        <StatColumn />
        <ActivitiesPanel onOpenRecords={openRecords} />

        <ViewControls mode={mode} onModeChange={setMode} />
        <TransitFloat />
        <Legend />

        <CommandBar onUiAction={handleUiAction} onNotify={notify} />
        <QuickInput onNotify={notify} />
      </div>

      <RecordsPanel
        open={recordsOpen}
        onClose={() => setRecordsOpen(false)}
        focusRecordId={focusRecordId}
        initialFilter={recordsFilter as any}
        onNotify={notify}
      />

      <RatesPanel open={ratesOpen} onClose={() => setRatesOpen(false)} initialQuery={panelQuery} />
      <CompaniesPanel open={companiesOpen} onClose={() => setCompaniesOpen(false)} initialQuery={panelQuery} />
      <FertilizerPanel
        open={fertilizerOpen}
        onClose={() => setFertilizerOpen(false)}
        highlightText={fertHighlight}
      />

      <RouterPanel
        open={routerOpen}
        onClose={() => setRouterOpen(false)}
        initialTab={routerTab}
        onNotify={notify}
      />

      <div className="toast-wrap">
        {notices.map((n) => (
          <div key={n.id} className="toast">
            <span>{n.msg}</span>
          </div>
        ))}
        {topUndo && (
          <div className="toast">
            <span>{topUndo.description}</span>
            <button
              onClick={() => {
                const action = store.popUndo();
                if (action) notify(`Undone — ${action.description}.`, 'ok');
              }}
            >
              UNDO
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
