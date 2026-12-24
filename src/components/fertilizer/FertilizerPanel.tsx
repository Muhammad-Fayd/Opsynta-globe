/**
 * FertilizerPanel — dedicated fertilizer import intelligence section.
 *
 * Everything comes from the AM research brief: company database with
 * classifications and data gaps, product-to-prospect mapping, origin matrix,
 * priority shortlist, ports / cargo profile and the source register. It never
 * claims B/L-level shipment data or private contacts the brief says are not
 * publicly available.
 */

import { useEffect, useMemo, useState } from 'react';
import type { FertClass, FertilizerCompany } from '../../data/fertilizer';
import { PublicEvidenceSection } from './PublicEvidenceSection';
import { SupplierDatabaseSection } from './SupplierDatabaseSection';
import { SupplierResearchSection } from './SupplierResearchSection';
import {
  ALL_FERTILIZER_COMPANIES,
  FERTILIZER_CARGO,
  FERTILIZER_CARRIER_OPTIONS,
  FERTILIZER_CARRIER_WARNING,
  FERTILIZER_AM_PRIORITIES,
  FERTILIZER_BENCH_AS_OF,
  FERTILIZER_BENCH_GENERAL_REFS,
  FERTILIZER_BENCH_QUOTES,
  FERTILIZER_BENCH_SOURCE_FILE,
  FERTILIZER_BENCH_SOURCE_URL,
  FERTILIZER_BENCH_WARNINGS,
  FERTILIZER_CONTEXT,
  FERTILIZER_DB_MERGE,
  FERTILIZER_DB_SHORTLIST,
  FERTILIZER_FREIGHT_ANALYSIS,
  FERTILIZER_FREIGHT_AS_OF,
  FERTILIZER_FREIGHT_BASIS,
  FERTILIZER_FREIGHT_LANES,
  FERTILIZER_FREIGHT_NOTE,
  FERTILIZER_FREIGHT_READING,
  FERTILIZER_ORIGINS,
  FERTILIZER_PORTS,
  FERTILIZER_PRIORITIES,
  FERTILIZER_PRODUCTS,
  FERTILIZER_QUOTE_CHECKS,
  FERTILIZER_ROUTE_NOTES,
  FERTILIZER_SOURCES,
  FERTILIZER_TRANSIT_NOTE,
  FERT_CLASS_DESC,
  FERT_CLASS_LABEL,
  FERT_CLASS_ORDER,
  FERT_BUCKETS,
  IMPORTERS_DB_META,
  benchmarkLines,
  benchmarkRoutes,
  fertilizerCompaniesByBucket,
  importFocusedCount,
} from '../../data/fertilizer';

function classSlug(c: FertilizerCompany['classification']): string {
  return c === 'A/B' ? 'ab' : c.toLowerCase();
}

function FertCompanyCard({ company }: { company: FertilizerCompany }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`company-card ${open ? 'open' : ''}`}>
      <button className="company-head" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="company-title">
          <b>{company.name}</b>
          <small>
            {company.category} · {company.location}
          </small>
        </span>
        {company.priorityTier && <span className="fert-tier-badge">T{company.priorityTier}</span>}
        <span className={`fert-class fc-${classSlug(company.classification)}`} title={FERT_CLASS_DESC[company.classification]}>
          {company.classification}
        </span>
      </button>
      <div className="company-tags">
        <span className="company-chip">{FERT_CLASS_LABEL[company.classification]}</span>
        {company.priorityTier && (
          <span className="company-chip role-prospect">Priority Tier {company.priorityTier}</span>
        )}
        {company.dataset === 'moa_db' && <span className="company-chip">MOA importer registry</span>}
        {company.dataset === 'both' && <span className="company-chip">AM brief + MOA registry</span>}
        {company.origin && <span className="company-chip">Origin: {company.origin}</span>}
      </div>
      {open && (
        <div className="company-detail">
          <div className="company-facts">
            <div>
              <span>Location</span>
              <b>{company.location}</b>
            </div>
            <div>
              <span>Category</span>
              <b>{company.category}</b>
            </div>
            <div>
              <span>Products / role</span>
              <b>{company.products || 'Not stated'}</b>
            </div>
            {company.nameAr && (
              <div>
                <span>Arabic name</span>
                <b dir="rtl">{company.nameAr}</b>
              </div>
            )}
            {company.origin && (
              <div>
                <span>Evidenced origin</span>
                <b>{company.origin}</b>
              </div>
            )}
            {company.supplier && (
              <div>
                <span>Foreign supplier</span>
                <b>{company.supplier}</b>
              </div>
            )}
            {company.port && (
              <div>
                <span>Port of entry</span>
                <b>{company.port}</b>
              </div>
            )}
            {company.website && (
              <div>
                <span>Website</span>
                <b>{company.website}</b>
              </div>
            )}
            {(company.email || company.phone) && (
              <div>
                <span>Contact</span>
                <b>{[company.email, company.phone].filter(Boolean).join(' · ')}</b>
              </div>
            )}
            {company.linkedin && (
              <div>
                <span>LinkedIn</span>
                <b>{company.linkedin}</b>
              </div>
            )}
          </div>
          <p className="company-evidence">
            <b>Evidence:</b> {company.evidence}
          </p>
          {company.gap && (
            <p className="company-evidence">
              <b>Data gap:</b> {company.gap}
            </p>
          )}
          {company.notes && (
            <p className="company-evidence">
              <b>Notes:</b> {company.notes}
            </p>
          )}
          <p className="company-disclaimer">{FERT_CLASS_DESC[company.classification]}</p>
        </div>
      )}
    </div>
  );
}

export function FertilizerPanel({
  open,
  onClose,
  highlightText,
}: {
  open: boolean;
  onClose: () => void;
  highlightText?: string;
}) {
  const [query, setQuery] = useState('');
  const [bucket, setBucket] = useState<'all' | FertilizerCompany['bucket']>('all');
  const [classFilter, setClassFilter] = useState<'all' | FertClass>('all');
  const [benchOpen, setBenchOpen] = useState(false);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      ALL_FERTILIZER_COMPANIES.filter((c) => {
        if (bucket !== 'all' && c.bucket !== bucket) return false;
        if (classFilter !== 'all' && c.classification !== classFilter) return false;
        if (!q) return true;
        return [c.name, c.nameAr, c.location, c.category, c.products, c.evidence, c.gap, c.origin, c.supplier, c.email, c.phone]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q);
      }),
    [q, bucket, classFilter]
  );
  const groups = useMemo(() => fertilizerCompaniesByBucket(filtered), [filtered]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setBucket('all');
    setClassFilter('all');
    setBenchOpen(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  /* when opened from global header search, jump to the matching entry */
  useEffect(() => {
    if (!open || !highlightText) return;
    const target = highlightText.toLowerCase().replace(/\s+/g, ' ').trim();
    const timer = window.setTimeout(() => {
      const candidates = Array.from(
        document.querySelectorAll<HTMLElement>(
          '.fert-modal .company-head, .fert-modal .fert-supplier-head, .fert-modal tbody tr'
        )
      );
      const match = candidates.find((el) =>
        (el.textContent ?? '').toLowerCase().replace(/\s+/g, ' ').includes(target)
      );
      if (!match) return;
      const container = match.closest('.company-card, .fert-supplier, tr');
      (container ?? match).setAttribute('data-search-hit', 'true');
      match.scrollIntoView({ block: 'center', behavior: 'smooth' });
      window.setTimeout(() => (container ?? match).removeAttribute('data-search-hit'), 4000);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [open, highlightText]);

  if (!open) return null;

  const localCount = ALL_FERTILIZER_COMPANIES.filter((c) => c.bucket === 'local_supply').length;
  const benchRouteStats = benchmarkRoutes();
  const benchLineStats = benchmarkLines();

  return (
    <div className="modal-veil" onClick={onClose}>
      <div
        className="modal companies-modal fert-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Fertilizer imports"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <h2>Fertilizer imports</h2>
            <div className="sub">
              Egypt fertilizer import map for AM Logistics: factories, suppliers, importing companies, origins and
              ports. Classifications and data gaps are preserved exactly as researched.
            </div>
          </div>
          <button className="close-x" onClick={onClose} aria-label="Close fertilizer imports">
            ×
          </button>
        </div>

        <div className="companies-toolbar">
          <input
            className="rates-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search company, product, location or evidence…"
            aria-label="Search fertilizer companies"
          />
          <select
            className="rates-select"
            value={bucket}
            onChange={(e) => setBucket(e.target.value as 'all' | FertilizerCompany['bucket'])}
            aria-label="Filter by company group"
          >
            <option value="all">All company groups</option>
            {FERT_BUCKETS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
          <select
            className="rates-select"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value as 'all' | FertClass)}
            aria-label="Filter by evidence class"
          >
            <option value="all">All classes</option>
            {FERT_CLASS_ORDER.map((c) => (
              <option key={c} value={c}>
                {FERT_CLASS_LABEL[c]}
              </option>
            ))}
          </select>
        </div>

        <div className="modal-body companies-body">
          <div className="companies-summary">
            <div className="rates-stat">
              <span>Companies</span>
              <b>{ALL_FERTILIZER_COMPANIES.length}</b>
            </div>
            <div className="rates-stat">
              <span>Import-focused</span>
              <b>{importFocusedCount()}</b>
            </div>
            <div className="rates-stat">
              <span>Local producers</span>
              <b>{localCount}</b>
            </div>
            <div className="rates-stat">
              <span>Entry ports</span>
              <b>{FERTILIZER_PORTS.length}</b>
            </div>
          </div>

          <div className="fert-warning">
            <b>Reality check</b>
            <p>{FERTILIZER_CONTEXT.caveat}</p>
          </div>

          <div className="fert-context">
            <b>{FERTILIZER_CONTEXT.title}</b>
            <p>{FERTILIZER_CONTEXT.body}</p>
          </div>

          {/* Priority shortlist */}
          <section className="rates-section">
            <h3 className="mini-title">Priority buyer shortlist</h3>
            <div className="fert-tiers">
              {FERTILIZER_PRIORITIES.map((t) => (
                <div className="fert-tier-card" key={t.tier}>
                  <div className="fert-tier-head">
                    <span className={`fert-tier-num ft-${t.tier}`}>Tier {t.tier}</span>
                    <b>{t.title}</b>
                  </div>
                  <div className="fert-tier-companies">
                    {t.companies.map((c) => (
                      <span className="rate-tag" key={c}>
                        {c}
                      </span>
                    ))}
                  </div>
                  <p>{t.why}</p>
                </div>
              ))}
            </div>
          </section>

          {/* AM shortlist from the importer database */}
          <section className="rates-section">
            <h3 className="mini-title">AM priority shortlist · importer database</h3>
            <div className="rates-table-wrap">
              <table className="rates-table fert-db-shortlist">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Company</th>
                    <th>Class</th>
                    <th>Import · product · size · FCL · repeat</th>
                    <th>Lane / pitch</th>
                  </tr>
                </thead>
                <tbody>
                  {FERTILIZER_DB_SHORTLIST.map((s) => (
                    <tr key={s.rank}>
                      <td>{s.rank}</td>
                      <td>
                        <b>{s.company}</b>
                      </td>
                      <td>
                        <span className={`fert-class fc-${s.classification.toLowerCase()}`}>{s.classification}</span>
                      </td>
                      <td className="fert-score-cell">
                        {[s.scores.imports, s.scores.relevance, s.scores.size, s.scores.fcl, s.scores.recurring].map((n, i) => (
                          <span className="fert-score-chip" key={i}>
                            {n}
                          </span>
                        ))}
                      </td>
                      <td>
                        {s.pitch}
                        {s.productTags.length > 0 && <span className="fert-tags-inline">{s.productTags.join(' · ')}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Database provenance */}
          <section className="rates-section">
            <h3 className="mini-title">About the importer database</h3>
            <div className="fert-context">
              <b>{IMPORTERS_DB_META.title}</b>
              <p>
                Prepared {IMPORTERS_DB_META.prepared}. {IMPORTERS_DB_META.evidenceBase}
              </p>
              <p>{IMPORTERS_DB_META.paywalledNote}</p>
              <ul className="fert-reading">
                {IMPORTERS_DB_META.caveats.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
            <p className="fert-note">
              Merged without duplication: {FERTILIZER_DB_MERGE.importerRows} importer rows +{' '}
              {FERTILIZER_DB_MERGE.briefCompanies} AM-brief entries − {FERTILIZER_DB_MERGE.mergedDuplicates} overlapping
              entities = {FERTILIZER_DB_MERGE.total} unique companies.
            </p>
          </section>

          {/* Company database */}
          <section className="rates-section">
            <h3 className="mini-title">Egyptian fertilizer company database</h3>
            {groups.length === 0 && <div className="rates-empty">No company matches the current filters.</div>}
            {groups.map(({ bucket: b, companies }) => (
              <div className="company-group" key={b.id}>
                <div className="company-group-head fert-group-head">
                  <span className="company-group-title">
                    <b>{b.label}</b>
                    <small>{b.description}</small>
                  </span>
                  <span className="company-group-count">{companies.length}</span>
                </div>
                <div className="company-list">
                  {companies.map((c) => (
                    <FertCompanyCard key={c.id} company={c} />
                  ))}
                </div>
              </div>
            ))}
          </section>

          {/* Product mapping */}
          <section className="rates-section">
            <h3 className="mini-title">Product → prospect mapping</h3>
            <div className="rates-table-wrap">
              <table className="rates-table fert-products">
                <thead>
                  <tr>
                    <th>Product family</th>
                    <th>HS code</th>
                    <th>Target companies</th>
                  </tr>
                </thead>
                <tbody>
                  {FERTILIZER_PRODUCTS.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <b>{p.product}</b>
                      </td>
                      <td>{p.hs}</td>
                      <td>{p.targets.join(' · ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Origins */}
          <section className="rates-section">
            <h3 className="mini-title">Country-of-origin matrix (public trade data)</h3>
            <div className="fert-origin-grid">
              {FERTILIZER_ORIGINS.map((block) => (
                <div className="fert-origin-card" key={block.id}>
                  <div className="fert-origin-head">
                    <b>{block.title}</b>
                    <span>
                      {block.period} · USD {block.totalUsdM.toFixed(2)}M total
                    </span>
                  </div>
                  {block.rows.map((r) => (
                    <div className="fert-origin-row" key={r.country}>
                      <span className="fert-origin-country">{r.country}</span>
                      <span className="fert-origin-bar">
                        <i style={{ width: `${(r.valueUsdM / block.totalUsdM) * 100}%` }} />
                      </span>
                      <span className="fert-origin-value">
                        {r.valueUsdM.toFixed(2)}
                        {r.yoyUsdM !== undefined && (
                          <small className={r.yoyUsdM >= 0 ? 'up' : 'down'}>
                            {' '}
                            {r.yoyUsdM >= 0 ? '+' : ''}
                            {r.yoyUsdM.toFixed(2)} YoY
                          </small>
                        )}
                      </span>
                    </div>
                  ))}
                  {block.composition && <p className="fert-note">{block.composition}</p>}
                  <p className="fert-note">{block.note}</p>
                </div>
              ))}
            </div>
            <p className="fert-note">Values in USD million (the brief's figures). Source data was not re-fetched here.</p>
          </section>

          {/* Ports & cargo */}
          <section className="rates-section">
            <h3 className="mini-title">Ports & cargo profile</h3>
            <div className="fert-port-grid">
              {FERTILIZER_PORTS.map((p) => (
                <div className="fert-port" key={p.id}>
                  <div className="fert-port-head">
                    <b>{p.name}</b>
                    <span>{p.codes}</span>
                  </div>
                  <div className="fert-port-role">{p.role}</div>
                  <p>{p.cargo}</p>
                  <p className="fert-note">Hinterland: {p.hinterland}</p>
                </div>
              ))}
            </div>
            <div className="fert-cargo">
              {FERTILIZER_CARGO.map((c) => (
                <div className="fert-cargo-item" key={c.id}>
                  <b>{c.title}</b>
                  <p>{c.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* China -> Egypt freight indications */}
          <section className="rates-section">
            <h3 className="mini-title">
              China → Egypt freight indications
              <span className="fert-asof">{FERTILIZER_FREIGHT_AS_OF}</span>
            </h3>
            <ul className="fert-basis">
              {FERTILIZER_FREIGHT_BASIS.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <div className="rates-table-wrap">
              <table className="rates-table fert-freight-table">
                <thead>
                  <tr>
                    <th>China POL</th>
                    <th>→ Alexandria / Dekheila</th>
                    <th>→ Ain Sokhna</th>
                  </tr>
                </thead>
                <tbody>
                  {FERTILIZER_FREIGHT_LANES.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <b>{l.originPort}</b>
                      </td>
                      <td>{l.toAlexandria}</td>
                      <td>{l.toSokhna}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {FERTILIZER_FREIGHT_LANES.filter((l) => l.caveat).map((l) => (
              <p className="fert-note" key={l.id}>
                {l.caveat}
              </p>
            ))}
            <ul className="fert-reading">
              {FERTILIZER_FREIGHT_READING.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <p className="fert-note">{FERTILIZER_FREIGHT_NOTE}</p>
          </section>

          {/* Carrier shortlist + AM priorities */}
          <section className="rates-section">
            <h3 className="mini-title">Carrier shortlist &amp; AM quote priorities</h3>
            <div className="fert-carrier-list">
              {FERTILIZER_CARRIER_OPTIONS.map((c) => (
                <div className="fert-carrier" key={c.id}>
                  <span className="fert-carrier-rank">{c.rank}</span>
                  <div className="fert-carrier-body">
                    <div className="fert-carrier-head">
                      <b>{c.carrier}</b>
                      <span className="rate-tag">{c.focus}</span>
                      {c.service && <span className="fert-service">{c.service}</span>}
                    </div>
                    <p>{c.evidence}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="fert-am-priorities">
              {FERTILIZER_AM_PRIORITIES.map((p) => (
                <div className="fert-am-priority" key={p.priority}>
                  <div className="fert-am-priority-head">
                    <span className={`fert-tier-num ft-${p.priority}`}>Priority {p.priority}</span>
                    <span className="fert-am-use">{p.use}</span>
                  </div>
                  <div className="fert-tier-companies">
                    {p.carriers.map((c) => (
                      <span className="rate-tag" key={c}>
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="fert-warning">
              <b>Note</b>
              <p>{FERTILIZER_CARRIER_WARNING}</p>
            </div>
          </section>

          {/* Research 2: routings, transit and quote conditions */}
          <section className="rates-section">
            <h3 className="mini-title">Documented routings &amp; transit (Dec 2026)</h3>
            <div className="fert-route-list">
              {FERTILIZER_ROUTE_NOTES.map((r) => (
                <div className="fert-route" key={r.id}>
                  <span className="fert-route-carrier">{r.carrier}</span>
                  <div className="fert-route-body">
                    <b>{r.lane}</b>
                    <p>{r.detail}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="fert-note">{FERTILIZER_TRANSIT_NOTE}</p>
            <div className="fert-quote-checks">
              {FERTILIZER_QUOTE_CHECKS.map((c) => (
                <div className="fert-quote-check" key={c.id}>
                  <b>{c.title}</b>
                  <p>{c.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Analysis across the three freight sources */}
          <section className="rates-section">
            <h3 className="mini-title">Data notes (analysis before saving)</h3>
            <ul className="fert-reading">
              {FERTILIZER_FREIGHT_ANALYSIS.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </section>

          {/* Attached 2024 workbook benchmark */}
          <section className="rates-section">
            <h3 className="mini-title">
              2024 China → Egypt benchmark
              <span className="fert-asof">{FERTILIZER_BENCH_AS_OF} · attached workbook</span>
            </h3>
            <div className="fert-warning">
              <b>Historical only - not current</b>
              <p>
                Use this to understand the market shape, never to price a 2026 shipment. Compare with the December
                2026 indications above but never mix or average them.
              </p>
            </div>
            <div className="rates-table-wrap">
              <table className="rates-table fert-bench-table">
                <thead>
                  <tr>
                    <th>Route</th>
                    <th>Quotes</th>
                    <th>Avg 20GP</th>
                    <th>Avg 40HQ</th>
                    <th>Min 40HQ</th>
                    <th>Max 40HQ</th>
                    <th>Lines</th>
                  </tr>
                </thead>
                <tbody>
                  {benchRouteStats.map((r) => (
                    <tr key={`${r.pol}-${r.pod}`}>
                      <td>
                        <b>
                          {r.pol} → {r.pod}
                        </b>
                      </td>
                      <td>{r.count}</td>
                      <td>${r.avg20.toLocaleString('en-US')}</td>
                      <td>${r.avg40hq.toLocaleString('en-US')}</td>
                      <td>${r.min40hq.toLocaleString('en-US')}</td>
                      <td>${r.max40hq.toLocaleString('en-US')}</td>
                      <td>{r.carriers.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="fert-note">
              The workbook has no quotes for Qingdao → Alexandria or Tianjin → Alexandria, so those pairs are absent
              from this table.
            </p>
            <div className="rates-table-wrap">
              <table className="rates-table fert-bench-table">
                <thead>
                  <tr>
                    <th>Line</th>
                    <th>Egyptian ports</th>
                    <th>Quotes</th>
                    <th>Avg 40HQ</th>
                    <th>Min 40HQ</th>
                    <th>Direct</th>
                  </tr>
                </thead>
                <tbody>
                  {benchLineStats.map((l) => (
                    <tr key={l.carrier}>
                      <td>
                        <b>{l.carrier}</b>
                      </td>
                      <td>{l.ports.join(' · ')}</td>
                      <td>{l.count}</td>
                      <td>${l.avg40hq.toLocaleString('en-US')}</td>
                      <td>${l.min40hq.toLocaleString('en-US')}</td>
                      <td>{l.directMode === 'all-direct' ? 'All direct' : l.directMode === 'all-transshipment' ? 'Transshipment' : 'Some direct'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="fert-general-refs">
              {FERTILIZER_BENCH_GENERAL_REFS.map((ref) => (
                <div key={ref.label}>
                  <span>{ref.label}</span>
                  <b>{ref.value}</b>
                </div>
              ))}
            </div>
            <button className="btn fert-bench-toggle" onClick={() => setBenchOpen((v) => !v)}>
              {benchOpen ? 'HIDE' : 'SHOW'} {FERTILIZER_BENCH_QUOTES.length} DETAILED QUOTES
            </button>
            {benchOpen && (
              <div className="rates-table-wrap fert-bench-detail">
                <table className="rates-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>POL</th>
                      <th>POD</th>
                      <th>20GP</th>
                      <th>40GP</th>
                      <th>40HQ</th>
                      <th>Line</th>
                      <th>Direct</th>
                      <th>Days</th>
                      <th>Valid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {FERTILIZER_BENCH_QUOTES.map((q) => (
                      <tr key={q.id}>
                        <td>{q.id}</td>
                        <td>{q.pol}</td>
                        <td>{q.pod}</td>
                        <td>{q.gp20}</td>
                        <td>{q.gp40}</td>
                        <td>{q.hq40}</td>
                        <td>{q.carrier}</td>
                        <td>{q.direct ? 'Direct' : 'Transshipment'}</td>
                        <td>{q.transitDays}</td>
                        <td>{q.valid}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <ul className="fert-reading">
              {FERTILIZER_BENCH_WARNINGS.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
            <p className="fert-note">
              Source: {FERTILIZER_BENCH_SOURCE_FILE} · {FERTILIZER_BENCH_SOURCE_URL}
            </p>
          </section>

          {/* Research 2: public-evidence importer & buyer baseline */}
          <PublicEvidenceSection />

          {/* MAP / MKP Global Suppliers Database 2024-2026 (attached workbook) */}
          <SupplierDatabaseSection />

          {/* MAP / MKP supplier research (R1 + R2) */}
          <SupplierResearchSection />

          {/* Sources */}
          <section className="rates-section">
            <h3 className="mini-title">Source register</h3>
            <ul className="fert-sources">
              {FERTILIZER_SOURCES.map((s) => (
                <li key={s.id}>
                  <a href={s.url} target="_blank" rel="noreferrer">
                    {s.label}
                  </a>
                  <span>{s.url}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="modal-foot">
          <span className="rates-foot-note">
            Company classifications and gaps come from the AM research brief and the MOA importer database; trade
            figures are public UN Comtrade / WITS / OEC / Trading Economics baselines and were not re-audited here. No
            B/L-level shipment counts, tonnage per buyer or private buyer contacts are claimed. Confirm every lead
            directly before quoting.
          </span>
        </div>
      </div>
    </div>
  );
}
