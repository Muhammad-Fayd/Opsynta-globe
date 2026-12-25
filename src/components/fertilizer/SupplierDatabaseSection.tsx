/**
 * SupplierDatabaseSection - MAP / MKP Global Suppliers Database 2024-2026
 * (the supplied Excel workbook) rendered inside the fertilizer panel.
 *
 * The Master Database is the canonical 45-company list; the China/Global
 * sheet views, the product-matrix flags and the source-register links are
 * already merged into the records (see mapMkpSupplierDatabase.ts).
 */

import { useMemo, useState } from 'react';
import { useT } from '../../hooks/useLang';
import type { MapMkpCompany } from '../../data/mapMkpSupplierDatabase';
import {
  EGYPT_MARKET_FIT,
  EGYPT_TRADE_DATA,
  EGYPT_TRADE_KEY_FINDINGS,
  MAP_MKP_COMPANIES,
  PRIORITY_SUPPLIERS,
  SUPPLIER_DB_GENERAL_SOURCES,
  SUPPLIER_DB_HIGHLIGHTS,
  SUPPLIER_DB_META,
  SUPPLIER_DB_READ_ME,
} from '../../data/mapMkpSupplierDatabase';

function fmtUsd(n: number | undefined): string {
  if (n === undefined) return 'Not reported';
  if (n >= 1_000_000) return `US$${(n / 1_000_000).toFixed(2)}m`;
  return `US$${n.toLocaleString('en-US')}`;
}

function fmtKg(n: number | undefined): string {
  return n === undefined ? 'Not reported' : `${n.toLocaleString('en-US')} kg`;
}

function readMeSection(prefix: string) {
  return SUPPLIER_DB_READ_ME.find((s) => s.section.toLowerCase().startsWith(prefix.toLowerCase()));
}

function CompanyCard({ company }: { company: MapMkpCompany }) {
  const [open, setOpen] = useState(false);
  const facts: [string, string | undefined][] = [
    ['Local name', company.localName],
    ['City / region', company.cityRegion],
    ['Type', company.type],
    ['Products & grades', company.productsGrades],
    ['Capacity / scale', company.capacity],
    ['Address', company.address],
    ['Phone', company.phone],
    ['Email', company.email],
    ['WhatsApp / other', company.whatsappOther],
    ['Contact person', company.contactPerson],
    ['Export markets', company.exportMarkets],
    ['Website', company.website],
  ];

  return (
    <div className={`company-card ${open ? 'open' : ''}`}>
      <button className="company-head" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="company-title">
          <b>{company.name}</b>
          <small>
            {[company.country, company.cityRegion].filter(Boolean).join(' · ')}
          </small>
        </span>
        <span
          className={`fert-class fc-${company.classification.toLowerCase()}`}
          title={`Workbook class ${company.classification}`}
        >
          {company.classification}
        </span>
      </button>
      <div className="company-tags">
        {company.productMatrix.map((p) => (
          <span className="company-chip" key={p}>
            {p}
          </span>
        ))}
      </div>
      {open && (
        <div className="company-detail">
          <div className="company-facts">
            {facts
              .filter(([, v]) => !!v)
              .map(([k, v]) => (
                <div key={k}>
                  <span>{k}</span>
                  <b>{v}</b>
                </div>
              ))}
          </div>
          {company.notes && (
            <p className="company-evidence">
              <b>Notes:</b> {company.notes}
            </p>
          )}
          {company.evidenceLinks.length > 0 && (
            <div className="company-evidence">
              <b>Evidence links ({company.evidenceLinks.length}):</b>
              <ul className="fert-evidence-links">
                {company.evidenceLinks.map((u) => (
                  <li key={u}>
                    <a href={u} target="_blank" rel="noreferrer">
                      {u}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function SupplierDatabaseSection() {
  const t = useT();
  const [query, setQuery] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [tradeOpen, setTradeOpen] = useState(false);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      MAP_MKP_COMPANIES.filter((c) => {
        if (classFilter !== 'all' && c.classification !== classFilter) return false;
        if (!q) return true;
        return [
          c.name,
          c.localName,
          c.country,
          c.cityRegion,
          c.productsGrades,
          c.contactPerson,
          c.email,
          c.notes,
          ...c.productMatrix,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q);
      }),
    [q, classFilter]
  );
  const groups = useMemo(
    () =>
      ['A', 'B', 'C']
        .map((classification) => ({
          classification,
          companies: filtered.filter((c) => c.classification === classification).sort((a, b) => a.rank - b.rank),
        }))
        .filter((g) => g.companies.length > 0),
    [filtered]
  );

  const egyptConnection = readMeSection('THE EGYPT CONNECTION');
  const keyCaveats = readMeSection('KEY CAVEATS');
  const contactPolicy = readMeSection('CONTACT DATA POLICY');

  return (
    <section className="rates-section">
      <h3 className="mini-title">
        MAP / MKP Global Suppliers Database · 2024-2026
        <span className="fert-asof">Prepared {SUPPLIER_DB_META.prepared}</span>
      </h3>

      <div className="fert-context">
        <b>
          {SUPPLIER_DB_META.title} · <span dir="rtl">{SUPPLIER_DB_META.subtitle}</span>
        </b>
        <p>
          Contact-verified global database of MAP and MKP producers and suppliers (China-focused), built for AM
          Logistics to connect Egyptian fertilizer importers with factories. All 9 workbook sheets are saved:
          companies, product matrix, Egypt market fit, UN Comtrade trade data, priority shortlist and 126 evidence
          links.
        </p>
      </div>

      <h4 className="mini-title">Key highlights</h4>
      <ul className="fert-reading">
        {SUPPLIER_DB_HIGHLIGHTS.map((h) => (
          <li key={h.en}>{h.en}</li>
        ))}
      </ul>

      {egyptConnection && (
        <div className="fert-context">
          <b>The Egypt connection</b>
          <p>{egyptConnection.english}</p>
        </div>
      )}

      {keyCaveats && (
        <div className="fert-warning">
          <b>Key caveats</b>
          <p>{keyCaveats.english}</p>
        </div>
      )}

      <h4 className="mini-title">Company directory · {MAP_MKP_COMPANIES.length} unique suppliers</h4>
      <div className="companies-toolbar">
        <input
          className="rates-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('supplierDbSearch')}
          aria-label={t('supplierDbSearch')}
        />
        <select
          className="rates-select"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          aria-label="Filter by workbook class"
        >
          <option value="all">All classes</option>
          <option value="A">Class A · verified producer</option>
          <option value="B">Class B · strong secondary evidence</option>
          <option value="C">Class C · needs field verification</option>
        </select>
      </div>
      <div className="companies-summary">
        <div className="rates-stat">
          <span>Companies</span>
          <b>{SUPPLIER_DB_META.companyCount}</b>
        </div>
        <div className="rates-stat">
          <span>China</span>
          <b>{SUPPLIER_DB_META.chinaCompanies}</b>
        </div>
        <div className="rates-stat">
          <span>Outside China</span>
          <b>{SUPPLIER_DB_META.globalCompanies}</b>
        </div>
        <div className="rates-stat">
          <span>Evidence links</span>
          <b>{SUPPLIER_DB_META.sourceRegisterLinks}</b>
        </div>
      </div>
      {contactPolicy && <p className="fert-note">{contactPolicy.english}</p>}
      {groups.length === 0 && <div className="rates-empty">No supplier matches the current filters.</div>}
      {groups.map((g) => (
        <div className="company-group" key={g.classification}>
          <div className="company-group-head fert-group-head">
            <span className="company-group-title">
              <b>Class {g.classification}</b>
              <small>
                {g.classification === 'A'
                  ? 'Verified producer'
                  : g.classification === 'B'
                    ? 'Strong secondary evidence'
                    : 'Needs field verification'}
              </small>
            </span>
            <span className="company-group-count">{g.companies.length}</span>
          </div>
          <div className="company-list">
            {g.companies.map((c) => (
              <CompanyCard key={c.id} company={c} />
            ))}
          </div>
        </div>
      ))}

      <h4 className="mini-title">Egypt market fit · MOA-registered buyers ({EGYPT_MARKET_FIT.length})</h4>
      <div className="rates-table-wrap">
        <table className="rates-table fert-public-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Egyptian buyer</th>
              <th>Products registered</th>
              <th>Origin</th>
              <th>Class</th>
              <th>Date</th>
              <th>Supplier fit / recommendation</th>
            </tr>
          </thead>
          <tbody>
            {EGYPT_MARKET_FIT.map((r) => (
              <tr key={r.rank}>
                <td>{r.rank}</td>
                <td>
                  <b>{r.englishName}</b>
                  <span className="fert-tags-inline" dir="rtl">
                    {r.buyerAr}
                  </span>
                </td>
                <td>{r.productsRegistered}</td>
                <td>{r.origin}</td>
                <td>{r.classification}</td>
                <td>{r.date}</td>
                <td>{r.supplierFit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h4 className="mini-title">Priority shortlist · top 15 for Egypt</h4>
      <div className="rates-table-wrap">
        <table className="rates-table fert-public-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Company</th>
              <th>Class</th>
              <th>Key products</th>
              <th>Why for Egypt</th>
              <th>First action</th>
            </tr>
          </thead>
          <tbody>
            {PRIORITY_SUPPLIERS.map((r) => (
              <tr key={r.rank}>
                <td>{r.rank}</td>
                <td>
                  <b>{r.company}</b>
                  <span className="fert-tags-inline">{r.location}</span>
                </td>
                <td>{r.classification}</td>
                <td>{r.keyProducts}</td>
                <td>{r.whyForEgypt}</td>
                <td>{r.firstAction}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h4 className="mini-title">Egypt trade data · UN Comtrade 2022-2025</h4>
      <div className="fert-context">
        <b>Key findings</b>
        <p>{EGYPT_TRADE_KEY_FINDINGS.english}</p>
        <p dir="rtl">{EGYPT_TRADE_KEY_FINDINGS.arabic}</p>
      </div>
      <button className="btn fert-bench-toggle" onClick={() => setTradeOpen((v) => !v)}>
        {tradeOpen ? 'HIDE' : 'SHOW'} {EGYPT_TRADE_DATA.length} TRADE ROWS
      </button>
      {tradeOpen && (
        <div className="rates-table-wrap fert-bench-detail">
          <table className="rates-table fert-trade-table">
            <thead>
              <tr>
                <th>Year</th>
                <th>HS</th>
                <th>Product</th>
                <th>Partner</th>
                <th>Value</th>
                <th>Weight</th>
              </tr>
            </thead>
            <tbody>
              {EGYPT_TRADE_DATA.map((r, i) => (
                <tr key={`${r.year}-${r.hs}-${r.partner}-${i}`}>
                  <td>{r.year}</td>
                  <td>{r.hs}</td>
                  <td>{r.product}</td>
                  <td>{r.partner}</td>
                  <td>{fmtUsd(r.valueUsd)}</td>
                  <td>{fmtKg(r.weightKg)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h4 className="mini-title">Source register</h4>
      <p className="fert-note">
        All {SUPPLIER_DB_META.sourceRegisterLinks} evidence links are stored once in the app: each company's links
        appear in its card above. The {SUPPLIER_DB_GENERAL_SOURCES.length} general links not attached to a company are
        listed here.
      </p>
      <ul className="fert-sources">
        {SUPPLIER_DB_GENERAL_SOURCES.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noreferrer">
              {s.usedFor}
            </a>
            <span>
              {s.region} · {s.url}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
