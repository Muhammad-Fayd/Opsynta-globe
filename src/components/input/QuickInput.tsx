/**
 * Quick Intelligence Input (Section 7) — the "+ Intelligence" control.
 *
 * One simple panel, three input methods:
 *  A. Direct text (paste/type anything logistics related)
 *  B. URL / web link (fetched through the local proxy; failures are explained
 *     and never silently treated as processed)
 *  C. PDF upload (text extracted in-browser; scanned PDFs are flagged instead
 *     of OCR-guessed)
 *
 * Everything then goes through the extraction pipeline into the ReviewModal
 * where records are approved, corrected or rejected before touching the globe.
 */

import { useEffect, useRef, useState } from 'react';
import { useT } from '../../hooks/useLang';
import { fetchUrlContent } from '../../services/urlFetch';
import { extractCandidatesSmart, type ExtractionEngine } from '../../services/extraction/llm';
import { store } from '../../services/store';
import { sound } from '../../audio/sound';
import type { IntelligenceRecord, SourceRecord } from '../../types';
import { ReviewModal } from './ReviewModal';

type Tab = 'text' | 'url' | 'pdf';

interface FetchedPage {
  url: string;
  title?: string | null;
  text: string;
}

export function QuickInput({ onNotify }: { onNotify: (msg: string, kind?: 'ok' | 'warn' | 'err') => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('text');
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [fetched, setFetched] = useState<FetchedPage | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'warn' | 'err'; msg: string } | null>(null);
  const [pdfs, setPdfs] = useState<{ file: File; text: string; pages: number; size: number }[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [review, setReview] = useState<{
    sources: SourceRecord[];
    candidates: IntelligenceRecord[];
    engine: ExtractionEngine;
    model?: string;
  } | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);

  /* opened from the icon rail / hero CTA (and still from the mobile FAB) */
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener('opsynta:open-input', onOpen);
    return () => window.removeEventListener('opsynta:open-input', onOpen);
  }, []);

  const reset = () => {
    setText('');
    setUrl('');
    setFetched(null);
    setPdfs([]);
    setFeedback(null);
  };

  /* ------------------------------ submissions ---------------------------- */

  const submitText = async () => {
    if (text.trim().length < 10) {
      setFeedback({ kind: 'warn', msg: 'Paste or type a little more information first (at least a sentence).' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await extractCandidatesSmart(text, { source_type: 'text' });
      setReview({ sources: [res.source], candidates: res.candidates, engine: res.engine, model: res.model });
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const submitUrl = async () => {
    if (!url.trim()) {
      setFeedback({ kind: 'warn', msg: 'Paste a link first.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    const res = await fetchUrlContent(url.trim());
    setBusy(false);

    if (!res.ok) {
      sound.play('error');
      setFetched(null);
      setFeedback({
        kind: res.status === 'auth-required' || res.status === 'empty-content' ? 'warn' : 'err',
        msg: res.message || 'The link could not be processed.',
      });
      return;
    }
    if (res.kind === 'pdf') {
      setFeedback({ kind: 'warn', msg: res.message || 'This link is a PDF — download it and use the PDF tab to process it.' });
      return;
    }
    setFetched({ url: res.url!, title: res.title, text: res.text || '' });
    setFeedback({ kind: 'ok', msg: 'Page content retrieved — review the captured text, then submit it for extraction.' });
  };

  const submitFetched = async () => {
    if (!fetched) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await extractCandidatesSmart(fetched.text, {
        source_type: 'url',
        url: fetched.url,
        title: fetched.title ?? undefined,
      });
      setReview({ sources: [res.source], candidates: res.candidates, engine: res.engine, model: res.model });
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    // pdf.js is ~400 KB — load it lazily only when a PDF is actually selected.
    let extractPdfText: typeof import('../../services/pdf').extractPdfText;
    try {
      ({ extractPdfText } = await import('../../services/pdf'));
    } catch {
      setBusy(false);
      setFeedback({ kind: 'err', msg: 'The PDF reader could not be loaded. Check your connection and try again.' });
      return;
    }
    for (const file of Array.from(files)) {
      if (file.size > 15 * 1024 * 1024) {
        setFeedback({ kind: 'warn', msg: `${file.name} is larger than 15 MB — extract only smaller PDFs in this prototype.` });
        continue;
      }
      if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) {
        setFeedback({ kind: 'warn', msg: `${file.name} is not a PDF. For other files, copy the text into the Text tab.` });
        continue;
      }
      const res = await extractPdfText(file);
      if (!res.ok) {
        sound.play('error');
        setFeedback({ kind: 'err', msg: res.message || 'The PDF could not be read.' });
        continue;
      }
      setPdfs((prev) => [...prev, { file, text: res.text, pages: res.pages, size: file.size }]);
      setFeedback({
        kind: 'ok',
        msg: `${file.name}: text extracted from ${res.pages} page(s)${res.message ? ' — ' + res.message : ''}. Submit when ready.`,
      });
    }
    setBusy(false);
  };

  const submitPdfs = async () => {
    if (pdfs.length === 0) return;
    setBusy(true);
    setFeedback(null);
    try {
      // Multiple PDFs → one submission per file, reviewed together
      const all = await Promise.all(
        pdfs.map((p) =>
          extractCandidatesSmart(p.text, {
            source_type: 'pdf',
            fileReference: `${p.file.name} (${p.pages} pages, ${(p.size / 1024).toFixed(0)} KB — original kept on your machine)`,
          })
        )
      );
      // Multiple PDFs → one review session carrying every source, so each
      // record keeps its own PDF source attribution.
      setReview({
        sources: all.map((a) => a.source),
        candidates: all.flatMap((a) => a.candidates),
        engine: all.some((a) => a.engine === 'llm') ? 'llm' : 'rules',
        model: all.find((a) => a.model)?.model,
      });
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const finishReview = (kept: IntelligenceRecord[]) => {
    if (!review) return;
    if (kept.length > 0) {
      store.addRecords(review.sources, kept);
      onNotify(`${kept.length} record(s) published to the globe — see the records panel for sources.`, 'ok');
    } else {
      onNotify('Submission discarded — nothing was published.', 'warn');
    }
    setReview(null);
    reset();
  };

  const reviewSource = review?.sources[0];

  return (
    <>
      <button
        className="qi-fab"
        onClick={() => {
          sound.play('ui');
          setOpen(true);
        }}
        title="Quick Intelligence Input — text, link or PDF"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        {t('addIntelFab')}
      </button>

      {open && (
        <div className="modal-veil" onClick={() => setOpen(false)}>
          <div className="modal" style={{ width: 'min(680px, calc(100vw - 32px))' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2>Quick Intelligence Input</h2>
                <div className="sub">
                  Paste text, a link, or upload a PDF — the system extracts the facts, classifies them, and shows them for
                  your approval before anything reaches the globe.
                </div>
              </div>
              <button className="close-x" onClick={() => setOpen(false)}>
                ×
              </button>
            </div>

            <div className="modal-body">
              <div className="tabs">
                <button className={`tab ${tab === 'text' ? 'active' : ''}`} onClick={() => setTab('text')}>
                  TEXT / NOTES
                </button>
                <button className={`tab ${tab === 'url' ? 'active' : ''}`} onClick={() => setTab('url')}>
                  LINK
                </button>
                <button className={`tab ${tab === 'pdf' ? 'active' : ''}`} onClick={() => setTab('pdf')}>
                  PDF
                </button>
              </div>

              {tab === 'text' && (
                <div style={{ marginTop: 14 }}>
                  <textarea
                    className="qi-textarea"
                    placeholder={
                      'Paste anything logistics-related here — e.g.\n' +
                      '• shipment notes (POL / POD, commodity, equipment, ETA)\n' +
                      '• freight rates and transit times\n' +
                      '• country or port intelligence\n' +
                      '• agent / customer contact details\n' +
                      '• maritime news summaries'
                    }
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                  />
                  <div className="qi-hint">
                    No forms, no required fields — the extractor (AI model when configured, otherwise the built-in rule engine) identifies
                    what it can and clearly lists what it could not. Nothing reaches the globe until you review and approve it.
                  </div>
                </div>
              )}

              {tab === 'url' && (
                <div style={{ marginTop: 14 }}>
                  <div className="qi-url-row">
                    <input
                      className="qi-url-input"
                      placeholder="https://… maritime news article, port announcement, industry report"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && submitUrl()}
                    />
                    <button className="btn btn-primary" onClick={submitUrl} disabled={busy}>
                      {busy ? 'FETCHING…' : 'RETRIEVE'}
                    </button>
                  </div>
                  <div className="qi-hint">
                    The page is fetched through a local proxy. If the page is blocked, requires login, or is a PDF, you will be
                    told clearly — then simply paste its text in the TEXT tab instead.
                  </div>

                  {fetched && (
                    <div style={{ marginTop: 12 }}>
                      <div className="review-source">
                        <b>Captured page:</b> {fetched.title ?? fetched.url}
                        <div className="source-snippet">{fetched.text.slice(0, 2200)}</div>
                      </div>
                      <button className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => void submitFetched()} disabled={busy}>
                        {busy ? 'EXTRACTING…' : 'SUBMIT CAPTURED TEXT FOR REVIEW'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {tab === 'pdf' && (
                <div style={{ marginTop: 14 }}>
                  <div
                    className={`dropzone ${dragOver ? 'drag' : ''}`}
                    onClick={() => fileRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      onFiles(e.dataTransfer.files);
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                    <div>Drop PDF files here, or click to choose</div>
                    <div style={{ fontSize: 10.5, marginTop: 6, color: 'rgba(139,146,165,.75)' }}>
                      Text-based PDFs up to 15 MB · scanned/image-only PDFs are detected and skipped (no OCR)
                    </div>
                  </div>
                  <input ref={fileRef} type="file" accept="application/pdf" multiple hidden onChange={(e) => onFiles(e.target.files)} />

                  {pdfs.length > 0 && (
                    <div className="file-list">
                      {pdfs.map((p) => (
                        <div key={p.file.name} className="file-row">
                          <span className="fname">{p.file.name}</span>
                          <span className="fsize">
                            {p.pages} pages · {(p.size / 1024).toFixed(0)} KB · {p.text.length.toLocaleString()} chars extracted
                          </span>
                        </div>
                      ))}
                      <button className="btn btn-primary" onClick={() => void submitPdfs()} disabled={busy}>
                        {busy ? 'EXTRACTING…' : `SUBMIT ${pdfs.length} PDF${pdfs.length > 1 ? 'S' : ''} FOR REVIEW`}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {feedback && (
                <div className={`feedback ${feedback.kind === 'ok' ? 'ok' : feedback.kind === 'warn' ? 'warn' : 'err'}`}>{feedback.msg}</div>
              )}
            </div>

            {tab === 'text' && (
              <div className="modal-foot">
                <button className="btn btn-primary" onClick={() => void submitText()} disabled={busy}>
                  {busy ? 'EXTRACTING…' : 'SUBMIT FOR REVIEW'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {review && (
        <ReviewModal
          sourceText={reviewSource?.extracted_text || reviewSource?.original_text_reference || ''}
          sourceLabel={
            reviewSource?.source_type === 'url'
              ? `Web link: ${reviewSource?.original_url}`
              : reviewSource?.source_type === 'pdf'
              ? `PDF: ${reviewSource?.original_file_reference}`
              : 'Pasted text'
          }
          candidates={review.candidates}
          engine={review.engine}
          model={review.model}
          onFinish={finishReview}
          onClose={() => {
            setReview(null);
            reset();
            onNotify('Submission discarded — nothing was published.', 'warn');
          }}
        />
      )}
    </>
  );
}
