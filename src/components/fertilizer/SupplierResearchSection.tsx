/**
 * SupplierResearchSection - MAP / MKP manufacturer & supplier research
 * (R1 + R2, review date 22 December 2026) rendered inside the fertilizer panel.
 *
 * These are potential suppliers. No reviewed record links any of them to an
 * Egyptian importer, and contact data is published contact data - not verified
 * by an actual call.
 */

import {
  CONTACT_PRIORITIES,
  COUNTRY_RANKING_NOTE,
  CUSTOMS_CLASSIFICATION_NOTE,
  FERTILIZER_SUPPLIERS,
  GRADE_CONFUSION_NOTE,
  GRADE_CONFUSION_ROWS,
  JORDAN_INDIA_EXPORT_NOTE,
  MAP_CHINA_MARKET_CONTEXT,
  MARKET_REPORT_WATCHLIST,
  PRACTICAL_CONCLUSION,
  PRODUCT_STAGE_CAVEAT,
  PRODUCT_STAGE_MAP,
  QUALIFICATION_QUESTIONS,
  SHIPPING_SUITABILITY,
  SUPPLIER_DATA_QUALITY_NOTES,
  SUPPLIER_LINKS_TO_EGYPT,
  SUPPLIER_NEXT_STEPS,
  SUPPLIER_RESEARCH_AS_OF,
  SUPPLIER_RESEARCH_SUMMARY,
  SUPPLIER_RESEARCH_TITLE,
  SUPPLIER_SCOPE_LIMITS,
  SUPPLIER_TIER_LABEL,
  SUPPLIER_TIER_ORDER,
  SUPPLIER_VERIFICATION_METHOD,
  UNVERIFIED_OTHER_COUNTRIES_NOTE,
  WATCHLIST_NOTE,
} from '../../data/fertilizerSupplierResearch';
import type { FertilizerSupplier } from '../../data/fertilizerSupplierResearch';

function TierClass({ tier }: { tier: FertilizerSupplier['tier'] }) {
  const short =
    tier === 'china_factory' ? 'Factory' : tier === 'china_supplier' ? 'Supplier' : tier === 'global_producer' ? 'Global' : 'Unverified';
  const slug = tier === 'china_factory' ? 'b' : tier === 'china_supplier' ? 'c' : tier === 'global_producer' ? 'ab' : 'd';
  return <span className={`fert-class fc-${slug}`}>{short}</span>;
}

function SupplierCard({ s }: { s: FertilizerSupplier }) {
  return (
    <div className="fert-supplier">
      <div className="fert-supplier-head">
        <b>{s.name}</b>
        <span className="rate-tag">{s.country}</span>
        <TierClass tier={s.tier} />
        <span className="fert-service">
          Documented in {s.documentedIn.join(' · ')}
        </span>
      </div>
      {s.aliases && s.aliases.length > 0 && <p className="fert-note">Also listed as: {s.aliases.join(' · ')}</p>}
      {s.location && <p className="fert-note">Location: {s.location}</p>}
      <div className="fert-tier-companies">
        {s.products.map((p, i) => (
          <span className="company-chip" key={i}>
            {p.product}
            {p.detail ? ` · ${p.detail}` : ''}
          </span>
        ))}
      </div>
      {s.claims && s.claims.length > 0 && (
        <ul className="fert-reading">
          {s.claims.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}
      {s.contacts && s.contacts.length > 0 && (
        <ul className="fert-reading">
          {s.contacts.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}
      <p className="company-evidence">{s.assessment}</p>
    </div>
  );
}

export function SupplierResearchSection() {
  return (
    <section className="rates-section">
      <h3 className="mini-title">
        MAP / MKP supplier research · China &amp; global
        <span className="fert-asof">Review date {SUPPLIER_RESEARCH_AS_OF}</span>
      </h3>

      <div className="fert-context">
        <b>{SUPPLIER_RESEARCH_TITLE}</b>
        <p>{SUPPLIER_RESEARCH_SUMMARY}</p>
      </div>

      <div className="fert-warning">
        <b>Scope limit</b>
        <ul className="fert-reading">
          {SUPPLIER_SCOPE_LIMITS.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </div>

      <h4 className="mini-title">Data-quality notes</h4>
      <ul className="fert-reading">
        {SUPPLIER_DATA_QUALITY_NOTES.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>

      <h4 className="mini-title">China MAP market context · Volza</h4>
      <div className="companies-summary">
        <div className="rates-stat">
          <span>MAP suppliers in China</span>
          <b>{MAP_CHINA_MARKET_CONTEXT.volzaSuppliers}</b>
        </div>
        <div className="rates-stat">
          <span>Buyers</span>
          <b>{MAP_CHINA_MARKET_CONTEXT.volzaBuyers}</b>
        </div>
        <div className="rates-stat">
          <span>Top 3 share of exports</span>
          <b>{MAP_CHINA_MARKET_CONTEXT.combinedSharePct}%</b>
        </div>
      </div>
      <p className="fert-note">{MAP_CHINA_MARKET_CONTEXT.note}</p>

      <h4 className="mini-title">Supplier directory · {FERTILIZER_SUPPLIERS.length} unique companies</h4>
      <p className="fert-note">
        One card per company: entries appearing in both research parts are merged, not repeated. Contacts are as
        published and were not verified by an actual call.
      </p>
      {SUPPLIER_TIER_ORDER.map((tier) => {
        const rows = FERTILIZER_SUPPLIERS.filter((s) => s.tier === tier);
        if (rows.length === 0) return null;
        return (
          <div key={tier}>
            <h4 className="mini-title">
              {SUPPLIER_TIER_LABEL[tier]} ({rows.length})
            </h4>
            <div className="fert-supplier-list">
              {rows.map((s) => (
                <SupplierCard key={s.id} s={s} />
              ))}
            </div>
          </div>
        );
      })}

      <h4 className="mini-title">Before contacting: don't mix grades</h4>
      <div className="rates-table-wrap">
        <table className="rates-table fert-public-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Common grades to separate in a quote request</th>
            </tr>
          </thead>
          <tbody>
            {GRADE_CONFUSION_ROWS.map((r) => (
              <tr key={r.product}>
                <td>
                  <b>{r.product}</b>
                </td>
                <td>{r.gradesToSeparate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="fert-note">{GRADE_CONFUSION_NOTE}</p>

      <h4 className="mini-title">Product map by manufacturing stage</h4>
      <div className="fert-tiers">
        {PRODUCT_STAGE_MAP.map((p) => (
          <div className="fert-tier-card" key={p.stage}>
            <div className="fert-tier-head">
              <b>{p.stage}</b>
            </div>
            <div className="fert-tier-companies">
              {p.suppliers.map((s) => (
                <span className="rate-tag" key={s}>
                  {s}
                </span>
              ))}
            </div>
            <p>{p.note}</p>
          </div>
        ))}
      </div>
      <p className="fert-note">{PRODUCT_STAGE_CAVEAT}</p>

      <h4 className="mini-title">Commercial contact priorities for AM Logistics</h4>
      <div className="fert-tiers">
        {CONTACT_PRIORITIES.map((t) => (
          <div className="fert-tier-card" key={t.tier}>
            <div className="fert-tier-head">
              <span className={`fert-tier-num ft-${t.tier}`}>Priority {t.tier}</span>
              <b>{t.title}</b>
            </div>
            <ul className="fert-reading">
              {t.companies.map((c) => (
                <li key={c.name}>
                  <b>{c.name}</b> - {c.note}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <h4 className="mini-title">Shipping suitability: don't turn possibility into fact</h4>
      <ul className="fert-reading">
        {SHIPPING_SUITABILITY.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>

      <h4 className="mini-title">Qualification questions to send each factory</h4>
      <ol className="fert-questions">
        {QUALIFICATION_QUESTIONS.map((q) => (
          <li key={q}>{q}</li>
        ))}
      </ol>

      <div className="fert-warning">
        <b>Customs classification note</b>
        <p>{CUSTOMS_CLASSIFICATION_NOTE}</p>
      </div>

      <h4 className="mini-title">What links these suppliers to Egypt?</h4>
      <ul className="fert-reading">
        {SUPPLIER_LINKS_TO_EGYPT.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>

      <h4 className="mini-title">How to verify contact data before use</h4>
      <ol className="fert-questions">
        {SUPPLIER_VERIFICATION_METHOD.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ol>

      <h4 className="mini-title">Next steps</h4>
      <ul className="fert-reading">
        {SUPPLIER_NEXT_STEPS.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>

      <h4 className="mini-title">Market-report watchlist (not qualified suppliers)</h4>
      <div className="fert-tier-companies">
        {MARKET_REPORT_WATCHLIST.map((m) => (
          <span className="rate-tag" key={m}>
            {m}
          </span>
        ))}
      </div>
      <p className="fert-note">{WATCHLIST_NOTE}</p>
      <p className="fert-note">{COUNTRY_RANKING_NOTE}</p>
      <p className="fert-note">{UNVERIFIED_OTHER_COUNTRIES_NOTE}</p>
      <p className="fert-note">{JORDAN_INDIA_EXPORT_NOTE}</p>

      <div className="fert-context">
        <b>Practical conclusion</b>
        <p>{PRACTICAL_CONCLUSION}</p>
      </div>
    </section>
  );
}
