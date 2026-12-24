/**
 * PublicEvidenceSection - Research 2 "Egyptian fertilizer importers and
 * buyers: public-evidence baseline" rendered inside the fertilizer panel.
 *
 * Every figure is national-level or platform-level unless the row says
 * otherwise. No named Egyptian importer is presented as verified.
 */

import type { PublicEvidenceCompany } from '../../data/fertilizerPublicEvidence';
import {
  EGYPT_IMPORT_BASELINE_2024,
  HS3105_ORIGIN_2024,
  HS_SCREENING_CODES,
  HS_SCREENING_NOTE,
  IMPORT_BASELINE_CONTEXT,
  IMPORT_BASELINE_GAP_NOTE,
  MAP_DEMAND_LEAD,
  OPERATIONAL_CONCLUSION,
  OPPORTUNITY_LANES,
  PRIORITY_PRODUCT_LANES,
  PRIORITY_PROSPECTS,
  PRIORITY_PROSPECTS_NOTE,
  PRODUCT_EVIDENCE_ROWS,
  PUBLIC_EVIDENCE_AS_OF,
  PUBLIC_EVIDENCE_CLASS_KEY,
  PUBLIC_EVIDENCE_COMPANIES,
  PUBLIC_EVIDENCE_DB_QUALIFICATION,
  PUBLIC_EVIDENCE_FINDINGS,
  PUBLIC_EVIDENCE_GAPS,
  PUBLIC_EVIDENCE_HEADLINE,
  PUBLIC_EVIDENCE_LOCAL,
  PUBLIC_EVIDENCE_NEXT_STEP,
  PUBLIC_EVIDENCE_NPV_NOTE,
  PUBLIC_EVIDENCE_PROSPECTS,
  PUBLIC_EVIDENCE_SOURCES,
  PUBLIC_EVIDENCE_TITLE,
  VISIBLE_SHIPMENT_EXAMPLES,
  VOLZA_SUMMARY,
  ORIGIN_INTERPRETATION,
  formatUsd,
} from '../../data/fertilizerPublicEvidence';

function ClassBadge({ code }: { code: string }) {
  const slug = code.toLowerCase() === 'a/b' ? 'ab' : code.toLowerCase();
  return <span className={`fert-class fc-${slug}`}>{code}</span>;
}

function CompanyTable({ companies }: { companies: PublicEvidenceCompany[] }) {
  return (
    <div className="rates-table-wrap">
      <table className="rates-table fert-public-table">
        <thead>
          <tr>
            <th>Company</th>
            <th>Class</th>
            <th>Location</th>
            <th>Publicly described role &amp; product relevance</th>
            <th>Class &amp; evidence</th>
          </tr>
        </thead>
        <tbody>
          {companies.map((c) => (
            <tr key={c.id}>
              <td>
                <b>{c.name}</b>
                {c.nameAr && (
                  <span className="fert-tags-inline" dir="rtl">
                    {c.nameAr}
                  </span>
                )}
              </td>
              <td>
                <ClassBadge code={c.classification} />
              </td>
              <td>{c.location ?? <span className="fert-npv">NPV</span>}</td>
              <td>{c.role}</td>
              <td>{c.evidence}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PublicEvidenceSection() {
  const maxShare = Math.max(...HS3105_ORIGIN_2024.rows.map((r) => r.sharePct));

  return (
    <section className="rates-section">
      <h3 className="mini-title">
        Public-evidence baseline · Egyptian importer &amp; buyer research
        <span className="fert-asof">Evidence cutoff {PUBLIC_EVIDENCE_AS_OF}</span>
      </h3>

      <div className="fert-context">
        <b>{PUBLIC_EVIDENCE_TITLE}</b>
        <p>{PUBLIC_EVIDENCE_HEADLINE}</p>
      </div>

      <div className="fert-warning">
        <b>Evidence standard</b>
        <p>{PUBLIC_EVIDENCE_NPV_NOTE}</p>
      </div>

      <ul className="fert-reading">
        {PUBLIC_EVIDENCE_FINDINGS.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>

      <h4 className="mini-title">Classification key</h4>
      <div className="fert-tiers">
        {PUBLIC_EVIDENCE_CLASS_KEY.map((k) => (
          <div className="fert-tier-card" key={k.code}>
            <div className="fert-tier-head">
              <ClassBadge code={k.code} />
              <b>{k.label}</b>
            </div>
            <p>{k.description}</p>
          </div>
        ))}
      </div>

      <h4 className="mini-title">
        Master Egyptian company database · B/C sourcing &amp; prospect entries ({PUBLIC_EVIDENCE_PROSPECTS.length})
      </h4>
      <CompanyTable companies={PUBLIC_EVIDENCE_PROSPECTS} />
      <h4 className="mini-title">
        D · Local manufacturers &amp; distributors ({PUBLIC_EVIDENCE_LOCAL.length})
      </h4>
      <CompanyTable companies={PUBLIC_EVIDENCE_LOCAL} />
      <p className="fert-note">{PUBLIC_EVIDENCE_DB_QUALIFICATION}</p>

      <h4 className="mini-title">Egyptian fertilizer import baseline · 2024</h4>
      <div className="fert-warning">
        <b>National totals, not company volumes</b>
        <p>{IMPORT_BASELINE_CONTEXT.sourceNote}</p>
      </div>
      <div className="rates-table-wrap">
        <table className="rates-table fert-public-table">
          <thead>
            <tr>
              <th>Product / HS line</th>
              <th>2024 reported import value</th>
              <th>2024 reported quantity</th>
              <th>What can safely be concluded</th>
            </tr>
          </thead>
          <tbody>
            {EGYPT_IMPORT_BASELINE_2024.map((r) => (
              <tr key={r.id}>
                <td>
                  <b>{r.product}</b>
                  <span className="fert-tags-inline">HS {r.hs}</span>
                </td>
                <td>{formatUsd(r.valueUsd)}</td>
                <td>
                  {r.quantityTonnes === null ? (
                    <span className="fert-npv">Not reported</span>
                  ) : (
                    `${r.quantityTonnes.toLocaleString('en-US')} t`
                  )}
                </td>
                <td>{r.conclusion}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="companies-summary">
        <div className="rates-stat">
          <span>HS 31 imports 2024 · WITS</span>
          <b>{formatUsd(IMPORT_BASELINE_CONTEXT.totalHs31Imports2024Usd)}</b>
        </div>
        <div className="rates-stat">
          <span>HS 3102 exports 2024 · WITS</span>
          <b>{IMPORT_BASELINE_CONTEXT.hs3102Exports2024.tonnes.toLocaleString('en-US')} t</b>
        </div>
        <div className="rates-stat">
          <span>HS 3102 export value</span>
          <b>{formatUsd(IMPORT_BASELINE_CONTEXT.hs3102Exports2024.usd)}</b>
        </div>
      </div>
      <p className="fert-note">{IMPORT_BASELINE_CONTEXT.hs3102Exports2024.note}</p>
      <p className="fert-note">{IMPORT_BASELINE_GAP_NOTE}</p>

      <h4 className="mini-title">Product-classification cautions</h4>
      <div className="fert-context">
        {HS_SCREENING_CODES.map((g) => (
          <p key={g.group}>
            <b>{g.group}:</b> {g.codes}
          </p>
        ))}
        <p className="fert-note">{HS_SCREENING_NOTE}</p>
      </div>

      <h4 className="mini-title">Country-of-origin &amp; supplier-country matrix</h4>
      <div className="fert-origin-grid">
        <div className="fert-origin-card">
          <div className="fert-origin-head">
            <b>Broad mixed fertilizers · HS 3105 · 2024</b>
            <span>
              {formatUsd(HS3105_ORIGIN_2024.totalUsdM * 1_000_000)} ·{' '}
              {HS3105_ORIGIN_2024.totalTonnes.toLocaleString('en-US')} t
            </span>
          </div>
          {HS3105_ORIGIN_2024.rows.map((r) => (
            <div className="fert-origin-row" key={r.country}>
              <span className="fert-origin-country">{r.country}</span>
              <span className="fert-origin-bar">
                <i style={{ width: `${(r.sharePct / maxShare) * 100}%` }} />
              </span>
              <span className="fert-origin-value">
                {r.sharePct}%<small> ~{formatUsd(r.approxValueUsdM * 1_000_000)}</small>
              </span>
            </div>
          ))}
          <p className="fert-note">{HS3105_ORIGIN_2024.note}</p>
        </div>
        <div className="fert-origin-card">
          <div className="fert-origin-head">
            <b>Volza shipment-database view</b>
            <span>aggregate only</span>
          </div>
          <div className="companies-summary">
            <div className="rates-stat">
              <span>Shipments</span>
              <b>{VOLZA_SUMMARY.shipments}</b>
            </div>
            <div className="rates-stat">
              <span>Buyers</span>
              <b>{VOLZA_SUMMARY.buyers}</b>
            </div>
            <div className="rates-stat">
              <span>Suppliers</span>
              <b>{VOLZA_SUMMARY.suppliers}</b>
            </div>
          </div>
          <p className="fert-note">Leading sources named: {VOLZA_SUMMARY.leadingSources.join(' · ')}</p>
          <p className="fert-note">{VOLZA_SUMMARY.note}</p>
          <p className="fert-note">{VISIBLE_SHIPMENT_EXAMPLES.note}</p>
        </div>
      </div>
      <p className="fert-note">{ORIGIN_INTERPRETATION}</p>

      <h4 className="mini-title">Product-based importer &amp; buyer lists</h4>
      <div className="fert-context">
        <b>No named A-class direct importer was established for any product below.</b>
        <p>
          The named companies in the prospect column are C/D leads only; the categories do not mean that they imported
          the listed product. A publicly posted inquiry is separated from a verified shipment.
        </p>
      </div>
      <div className="rates-table-wrap">
        <table className="rates-table fert-public-table">
          <thead>
            <tr>
              <th>Product requested</th>
              <th>Named A-class importer found?</th>
              <th>Prospect names / buyer evidence</th>
              <th>Product-level import evidence available</th>
            </tr>
          </thead>
          <tbody>
            {PRODUCT_EVIDENCE_ROWS.map((r) => (
              <tr key={r.id}>
                <td>
                  <b>{r.product}</b>
                </td>
                <td>{r.namedAClassImporter}</td>
                <td>{r.prospects}</td>
                <td>{r.evidence}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="fert-warning">
        <b>Product-specific demand lead</b>
        <p>
          {MAP_DEMAND_LEAD.product}: {MAP_DEMAND_LEAD.detail} Contact name shown: {MAP_DEMAND_LEAD.contactShown}.{' '}
          {MAP_DEMAND_LEAD.caveat}
        </p>
      </div>

      <h4 className="mini-title">Priority buyer shortlist for AM Logistics</h4>
      <p className="fert-note">{PRIORITY_PROSPECTS_NOTE}</p>
      <div className="rates-table-wrap">
        <table className="rates-table fert-public-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Prospect</th>
              <th>Class</th>
              <th>Why it merits attention</th>
              <th>What is not verified</th>
            </tr>
          </thead>
          <tbody>
            {PRIORITY_PROSPECTS.map((p) => (
              <tr key={p.rank}>
                <td>{p.rank}</td>
                <td>
                  <b>{p.prospect}</b>
                </td>
                <td>{p.classification}</td>
                <td>{p.why}</td>
                <td>{p.notVerified}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h4 className="mini-title">Priority product lanes</h4>
      <div className="fert-tiers">
        {PRIORITY_PRODUCT_LANES.map((l, i) => (
          <div className="fert-tier-card" key={l.id}>
            <div className="fert-tier-head">
              <span className="fert-tier-num">{String(i + 1).padStart(2, '0')}</span>
              <b>{l.title}</b>
            </div>
            <p>{l.detail}</p>
          </div>
        ))}
      </div>

      <h4 className="mini-title">Logistics opportunity map</h4>
      <div className="rates-table-wrap">
        <table className="rates-table fert-public-table">
          <thead>
            <tr>
              <th>Lane</th>
              <th>Documented evidence</th>
              <th>Logistics implication for AM Logistics</th>
              <th>Limits</th>
            </tr>
          </thead>
          <tbody>
            {OPPORTUNITY_LANES.map((l) => (
              <tr key={l.id}>
                <td>
                  <b>{l.lane}</b>
                </td>
                <td>{l.evidence}</td>
                <td>{l.implication}</td>
                <td>{l.limits}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="fert-warning">
        <b>Operational conclusion</b>
        <p>{OPERATIONAL_CONCLUSION}</p>
      </div>

      <h4 className="mini-title">Source register &amp; limitations</h4>
      <ul className="fert-sources">
        {PUBLIC_EVIDENCE_SOURCES.map((s) => (
          <li key={s.id}>
            <b>{s.label}</b>
            <span>{s.detail}</span>
          </li>
        ))}
      </ul>
      <div className="fert-warning">
        <b>Gaps that prevent an importer-grade database</b>
        <p>{PUBLIC_EVIDENCE_GAPS}</p>
        <p>{PUBLIC_EVIDENCE_NEXT_STEP}</p>
      </div>

      <p className="fert-note">
        Entries in this section: {PUBLIC_EVIDENCE_COMPANIES.length} companies ({PUBLIC_EVIDENCE_PROSPECTS.length}{' '}
        B/C prospect entries + {PUBLIC_EVIDENCE_LOCAL.length} D local entries).
      </p>
    </section>
  );
}
