/**
 * CommandBar — the lightweight text-command field (Section 11B).
 * Runs the command parser and reports the outcome; multi-match results
 * surface a picker that the user confirms before anything destructive.
 */

import { useState } from 'react';
import { useT } from '../../hooks/useLang';
import { runCommand } from '../../commands/commandParser';
import { store } from '../../services/store';
import type { IntelligenceRecord } from '../../types';
import { sound } from '../../audio/sound';

export function CommandBar({
  onUiAction,
  onNotify,
}: {
  onUiAction: (ui: { openRecords?: boolean; filter?: string; focusRecordId?: string; openHelp?: boolean }) => void;
  onNotify: (msg: string, kind?: 'ok' | 'warn' | 'err') => void;
}) {
  const t = useT();
  const [value, setValue] = useState('');
  const [picker, setPicker] = useState<{ command: string; matches: IntelligenceRecord[] } | null>(null);

  const submit = () => {
    if (!value.trim()) return;
    sound.play('ui');
    const out = runCommand(value);
    if (out.ui) onUiAction(out.ui);
    onNotify(out.message, out.ok ? 'ok' : 'warn');
    if (out.needsSelection) {
      setPicker(out.needsSelection); // keep the typed command visible while choosing
    } else if (out.ok) {
      setValue('');
    }
  };

  const applyPick = (recordId: string) => {
    if (!picker) return;
    const rec = store.record(recordId);
    if (!rec) return;
    if (picker.command === 'remove') {
      store.removeRecord(recordId, `Removed "${rec.subject}" (command)`);
      onNotify(`"${rec.subject}" removed from the globe. You can undo this.`, 'ok');
    } else if (picker.command === 'resolve') {
      store.resolveEvent(recordId);
      onNotify(`"${rec.subject}" marked as resolved. You can undo this.`, 'ok');
    } else if (picker.command === 'archive') {
      store.setStatus(recordId, 'archived', `Archived "${rec.subject}" (command)`);
      onNotify(`"${rec.subject}" archived. You can undo this.`, 'ok');
    } else if (picker.command === 'reject') {
      store.setStatus(recordId, 'rejected', `Rejected "${rec.subject}" (command)`);
      onNotify(`"${rec.subject}" rejected. You can undo this.`, 'ok');
    }
    setPicker(null);
    setValue('');
  };

  return (
    <>
      {picker && (
        <div className="modal-veil" onClick={() => setPicker(null)}>
          <div className="modal" style={{ width: 'min(560px, calc(100vw - 40px))' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2>{t('whichRecord')}</h2>
                <div className="sub">{picker.matches.length} records match — pick one to continue. Nothing is changed until you choose.</div>
              </div>
            </div>
            <div className="modal-body">
              <div className="review-grid">
                {picker.matches.map((m) => (
                  <div key={m.record_id} className="review-card">
                    <div className="review-card-head">
                      <h4>{m.subject}</h4>
                    </div>
                    <div className="review-card-body" style={{ fontSize: 12, color: 'rgba(214,226,255,.62)' }}>
                      {m.category} · status: {m.status} {m.isDemo ? '· demo' : ''}
                    </div>
                    <div className="review-actions">
                      <button className="btn btn-primary" onClick={() => applyPick(m.record_id)}>
                        THIS ONE
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setPicker(null)}>
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="command-bar">
        <svg className="cmd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="4 8 10 14 4 20" />
          <line x1="12" y1="19" x2="20" y2="19" />
        </svg>
        <input
          className="command-input"
          placeholder={t('commandPlaceholder')}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
            if (e.key === 'Escape') setPicker(null);
          }}
        />
        <button className="cmd-run" onClick={submit}>
          RUN
        </button>
      </div>
    </>
  );
}
