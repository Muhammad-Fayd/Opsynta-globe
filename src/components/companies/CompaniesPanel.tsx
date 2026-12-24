/**
 * CompaniesPanel — customers & companies directory.
 *
 * All companies extracted from the supplied documents, grouped into industry
 * sections and ranked inside each section by likelihood of working with AM
 * (never by company size). Scores from AM's internal prospect assessment are
 * shown as such; the rest are clearly labelled Opsynta estimates.
 */

import { useEffect, useMemo, useState } from 'react';
import type { CompanyCategoryId, CompanyProfile } from '../../data/companies';
import {
  COMPANIES,
  COMPANY_CATEGORIES,
  COMPANY_EVIDENCE_LABEL,
  COMPANY_ROLE_LABEL,
  COMPANY_SOURCE_DOCS,
  FIT_BAND_LABEL,
  companiesByCategory,
  fitBand,
  topProspect,
} from '../../data/companies';

function scoreLabel(c: CompanyProfile): string {
  if (c.fitSource === 'am_assessment') {
    return `AM internal score${c.amWave ? ` · ${c.amWave}` : ''}`;
  }
  return 'Opsynta estimate';
}

function CompanyCard({ company, rank }: { company: CompanyProfile; rank: number }) {
  const [open, setOpen] = useState(false);
  const band = fitBand(company.amFit);
  const source = COMPANY_SOURCE_DOCS.find((s) => s.id === company.sourceDoc);

  return (
    <div className={`company-card ${open ? 'open' : ''}`}>
      <button className="company-head" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="company-rank">{rank}</span>
        <span className="company-title">
          <b>{company.name}</b>
          <small>
            {company.entityType}
            {company.location ? ` · ${company.location}` : ''}
          </small>
        </span>
        <span className={`company-score cs-${band}`}>
          <b>{company.amFit}</b>
          <small>{FIT_BAND_LABEL[band]}</small>
        </span>
      </button>

      <div className="company-meter" aria-hidden="true">
        <i className={`cm-${band}`} style={{ width: `${company.amFit}%` }} />
      </div>

      <div className="company-tags">
        <span className={`company-chip role-${company.role}`}>{COMPANY_ROLE_LABEL[company.role]}</span>
        <span className={`company-chip ev-${company.evidence}`}>{COMPANY_EVIDENCE_LABEL[company.evidence]}</span>
        <span className={`company-chip src-${company.fitSource}`}>{scoreLabel(company)}</span>
      </div>

      {open && (
        <div className="company-detail">
          <ul className="company-reasons">
            {company.fitReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          <div className="company-facts">
            {company.contact && (
              <div>
                <span>Contact</span>
                <b>{company.contact}</b>
              </div>
            )}
            {company.website && (
              <div>
                <span>Website</span>
                <b>{company.website}</b>
              </div>
            )}
            {company.products && (
              <div>
                <span>Products / services</span>
                <b>{company.products}</b>
              </div>
            )}
            {company.location && (
              <div>
                <span>Location</span>
                <b>{company.location}</b>
              </div>
            )}
            <div>
              <span>Source</span>
              <b>{source?.label ?? company.sourceDoc}</b>
            </div>
            {company.researchSources && (
              <div>
                <span>Research sources</span>
                <b>
                  {company.researchSources.map((url, i) => (
                    <span key={url}>
                      {i > 0 && ' · '}
                      <a href={url} target="_blank" rel="noreferrer">
                        {url}
                      </a>
                    </span>
                  ))}
                </b>
              </div>
            )}
          </div>
          <p className="company-evidence">{company.evidenceNote}</p>
          <p className="company-disclaimer">
            Fit score = likelihood of working with AM, not company size. {company.fitSource === 'am_assessment' ? 'Score from AM’s internal assessment.' : 'Estimate only - not a verified probability.'}
          </p>
        </div>
      )}
    </div>
  );
}

export function CompaniesPanel({ open, onClose, initialQuery }: { open: boolean; onClose: () => void; initialQuery?: string }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | CompanyCategoryId>('all');
  const [amOnly, setAmOnly] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    return COMPANIES.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      if (amOnly && c.fitSource !== 'am_assessment') return false;
      if (!q) return true;
      const haystack = [
        c.name,
        c.entityType,
        c.location,
        c.products,
        c.contact,
        c.evidenceNote,
        ...c.fitReasons,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [q, category, amOnly]);

  const groups = useMemo(() => companiesByCategory(filtered), [filtered]);
  const amAssessed = COMPANIES.filter((c) => c.fitSource === 'am_assessment').length;
  const best = topProspect();

  useEffect(() => {
    if (!open) return;
    setQuery(initialQuery ?? '');
    setCategory('all');
    setAmOnly(false);
    setExpandedGroups(new Set());
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-veil companies-veil" onClick={onClose}>
      <div
        className="modal companies-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Companies and customers"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <h2>Companies &amp; customers</h2>
            <div className="sub">
              Extracted from the citrus, electronics and AM prospect documents. Each section is ranked by likelihood
              of working with AM - not by company size.
            </div>
          </div>
          <button className="close-x" onClick={onClose} aria-label="Close companies">
            ×
          </button>
        </div>

        <div className="companies-toolbar">
          <input
            className="rates-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search company, activity, location or contact…"
            aria-label="Search companies"
          />
          <select
            className="rates-select"
            value={category}
            onChange={(e) => setCategory(e.target.value as 'all' | CompanyCategoryId)}
            aria-label="Filter by section"
          >
            <option value="all">All sections</option>
            {COMPANY_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <label className="rates-toggle">
            <input type="checkbox" checked={amOnly} onChange={(e) => setAmOnly(e.target.checked)} />
            AM-assessed only
          </label>
        </div>

        <div className="modal-body companies-body">
          <div className="companies-summary">
            <div className="rates-stat">
              <span>Companies</span>
              <b>{COMPANIES.length}</b>
            </div>
            <div className="rates-stat">
              <span>Sections</span>
              <b>{COMPANY_CATEGORIES.length}</b>
            </div>
            <div className="rates-stat">
              <span>AM assessed</span>
              <b>{amAssessed}</b>
            </div>
            <div className="rates-stat">
              <span>Top prospect</span>
              <b>{best?.name ?? '—'}</b>
            </div>
          </div>

          {groups.length === 0 && <div className="rates-empty">No company matches the current filters.</div>}

          {groups.map(({ category: cat, companies }) => {
            const collapsed = expandedGroups.has(cat.id);
            return (
              <section className="company-group" key={cat.id}>
                <button
                  className="company-group-head"
                  onClick={() =>
                    setExpandedGroups((prev) => {
                      const next = new Set(prev);
                      next.has(cat.id) ? next.delete(cat.id) : next.add(cat.id);
                      return next;
                    })
                  }
                  aria-expanded={!collapsed}
                >
                  <span className="company-group-title">
                    <b>{cat.label}</b>
                    <small>{cat.description}</small>
                  </span>
                  <span className="company-group-count">
                    {companies.length} {collapsed ? '▸' : '▾'}
                  </span>
                </button>
                {!collapsed && (
                  <div className="company-list">
                    {companies.map((c, i) => (
                      <CompanyCard key={c.id} company={c} rank={i + 1} />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        <div className="modal-foot">
          <span className="rates-foot-note">
            Ranking measures fit with AM’s services, not size or revenue. AM internal scores come from the Food Africa
            &amp; Interpack prospect assessment; other scores are Opsynta estimates from a documented rubric and are not
            verified probabilities. Regulatory authorities and brand principals named only as market players are not
            counted as company prospects. Contact details come from the documents or the official sites listed on
            each card. Confirm contacts and current activity directly before outreach.
          </span>
        </div>
      </div>
    </div>
  );
}
