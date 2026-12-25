import { createDemoData } from '../src/data/demo';
import { amTrackerRecords, amTrackerSource } from '../src/data/amTracker';
import { migrateAppData } from '../src/services/migrations';
import { validateAppData, missingCriticalFields } from '../src/services/validation';
import { store } from '../src/services/store';
import { buildProviderStats, buildRateGroups, collectRateQuotes, formatAmount } from '../src/services/rates';
import { COMPANIES, COMPANY_CATEGORIES, companiesByCategory, fitBand, topProspect } from '../src/data/companies';
import {
  ALL_FERTILIZER_COMPANIES,
  FERTILIZER_AM_PRIORITIES,
  FERTILIZER_BENCH_GENERAL_REFS,
  FERTILIZER_BENCH_QUOTES,
  FERTILIZER_BENCH_WARNINGS,
  FERTILIZER_CARRIER_OPTIONS,
  FERTILIZER_CARRIER_WARNING,
  FERTILIZER_COMPANIES,
  FERTILIZER_CONTEXT,
  FERTILIZER_DB_MERGE,
  FERTILIZER_DB_SHORTLIST,
  FERTILIZER_FREIGHT_ANALYSIS,
  FERTILIZER_FREIGHT_AS_OF,
  FERTILIZER_FREIGHT_BASIS,
  FERTILIZER_FREIGHT_LANES,
  FERTILIZER_FREIGHT_READING,
  FERTILIZER_ORIGINS,
  FERTILIZER_PORTS,
  FERTILIZER_PRIORITIES,
  FERTILIZER_PRODUCTS,
  FERTILIZER_QUOTE_CHECKS,
  FERTILIZER_ROUTE_NOTES,
  FERTILIZER_SOURCES,
  FERTILIZER_TRANSIT_NOTE,
  benchmarkLines,
  benchmarkRoutes,
  fertilizerCompaniesByBucket,
  importFocusedCount,
} from '../src/data/fertilizer';
import {
  EGYPT_IMPORT_BASELINE_2024,
  HS3105_ORIGIN_2024,
  OPERATIONAL_CONCLUSION,
  OPPORTUNITY_LANES,
  PRIORITY_PRODUCT_LANES,
  PRIORITY_PROSPECTS,
  PRODUCT_EVIDENCE_ROWS,
  PUBLIC_EVIDENCE_COMPANIES,
  PUBLIC_EVIDENCE_SOURCES,
  VOLZA_SUMMARY,
  formatUsd,
} from '../src/data/fertilizerPublicEvidence';
import {
  CONTACT_PRIORITIES,
  FERTILIZER_SUPPLIERS,
  GRADE_CONFUSION_ROWS,
  MARKET_REPORT_WATCHLIST,
  PRODUCT_STAGE_MAP,
  QUALIFICATION_QUESTIONS,
  SHIPPING_SUITABILITY,
  SUPPLIER_LINKS_TO_EGYPT,
  SUPPLIER_TIER_ORDER,
} from '../src/data/fertilizerSupplierResearch';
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
  companiesByDbClass,
} from '../src/data/mapMkpSupplierDatabase';
import type { IntelligenceRecord, RateProviderType } from '../src/types';
import { STATUS_LABEL } from '../src/types';
import { GAZETTEER } from '../src/data/gazetteer';
import { searchOpsynta } from '../src/services/globalSearch';
import { UI, getLang, setLang, t } from '../src/i18n';
import { matchGazetteerLocation, routerStore } from '../src/router/store';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean) {
  if (cond) pass++;
  else {
    fail++;
    console.log('FAIL: ' + name);
  }
}

/* localStorage shim for Node */
(globalThis as any).localStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

/* ------------------------------ demo data --------------------------------- */

const demo = createDemoData();
const v = validateAppData(demo, new Set<string>(GAZETTEER.map((l) => l.id)));
check('demo dataset passes schema validation', v.ok);
if (!v.ok) console.log('  demo errors:', JSON.stringify(v.errors.slice(0, 5)));

check('STATUS_LABEL.approved is "Approved"', STATUS_LABEL.approved === 'Approved');

/* --------------------------- AM tracker extract --------------------------- */

const amDoc: any = {
  version: 2,
  schema_version: 2,
  records: amTrackerRecords,
  sources: [amTrackerSource],
  customLocations: [],
  savedAt: new Date().toISOString(),
};
const amVal = validateAppData(amDoc, new Set<string>(GAZETTEER.map((l) => l.id)));
check('AM tracker dataset passes schema validation', amVal.ok);
if (!amVal.ok) console.log('  AM tracker errors:', JSON.stringify(amVal.errors.slice(0, 8)));
check('AM tracker has 6 RFQ shipment records', amTrackerRecords.filter((r) => r.category === 'shipment').length === 6);
check('AM tracker has 5 quotation records', amTrackerRecords.filter((r) => r.category === 'rates_transit').length === 5);
check(
  'AM tracker shipments resolve both POL and POD to gazetteer ids',
  amTrackerRecords
    .filter((r) => r.category === 'shipment')
    .every((r) => {
      const p = r.payload as any;
      return !!GAZETTEER.find((g) => g.id === p.pol) && !!GAZETTEER.find((g) => g.id === p.pod);
    })
);
check(
  'AM tracker party records do not fabricate contact details',
  amTrackerRecords
    .filter((r) => r.category === 'agent_network')
    .every((r) => !(r.payload as any).contact && !(r.payload as any).location)
);
check('AM tracker records are seeded into the store', amTrackerRecords.every((r) => !!store.record(r.record_id)));
check('AM tracker source is seeded into the store', !!store.source(amTrackerSource.source_id));
const amKpis = store.kpis();
check('AM tracker shipments are published (KPI shipments >= 6)', amKpis.shipments >= 6);

/* --------------------------- freight rates section ------------------------- */

function rateRec(
  id: string,
  rate: string,
  opts: { route?: string; carrier?: string; type?: RateProviderType } = {}
): IntelligenceRecord {
  return {
    record_id: id,
    category: 'rates_transit',
    subject: id,
    payload: { rate, route: opts.route, carrier: opts.carrier, provider_type: opts.type },
    created_at: '2026-01-01T00:00:00Z',
    status: 'approved',
    confidence: 'explicit',
  } as IntelligenceRecord;
}

const q01 = amTrackerRecords.find((r) => r.record_id === 'am-q-01')!;
const q01Lines = collectRateQuotes([q01]);
check('rate parser splits Q-01 into 2 equipment lines', q01Lines.length === 2);
check(
  'rate parser reads Q-01 amounts 6,575 / 7,915',
  q01Lines.map((l) => l.amount).sort((a, b) => (a ?? 0) - (b ?? 0)).join(',') === '6575,7915'
);
check(
  'rate parser assigns 20GP and 40HC equipment',
  q01Lines.some((l) => l.equipmentKey === '20GP') && q01Lines.some((l) => l.equipmentKey === '40HC')
);
check('rate parser keeps USD currency', q01Lines.every((l) => l.currency === 'USD'));

const q03 = amTrackerRecords.find((r) => r.record_id === 'am-q-03')!;
const q03Lines = collectRateQuotes([q03]);
check('rate parser reads the Q-03 quoted amount', q03Lines.length === 1 && q03Lines[0].amount === 6971);
check('rate parser assigns the quoted 40 Reefer equipment', q03Lines[0]?.equipmentKey === '40Reefer');
check('single-line rate keeps the full original text', q03Lines[0]?.rawSegment === (q03.payload as any).rate);
const q05Lines = collectRateQuotes([amTrackerRecords.find((r) => r.record_id === 'am-q-05')!]);
check(
  'multi-line rate keeps the matching segment per line',
  q05Lines.length === 2 &&
    q05Lines.some((l) => l.equipmentKey === '20Reefer' && l.rawSegment?.includes("20' Reefer")) &&
    q05Lines.some((l) => l.equipmentKey === '40Reefer' && l.rawSegment?.includes("40' Reefer"))
);
check('formatAmount renders currency + thousands', formatAmount(6575, 'USD') === 'USD 6,575');

const q03q04 = buildRateGroups(collectRateQuotes([q03, amTrackerRecords.find((r) => r.record_id === 'am-q-04')!]));
check('identical lane quotes are grouped together', q03q04.length === 1 && q03q04[0].comparable);
check('tied cheapest quotes are both marked best', q03q04[0]?.peers.every((p) => p.rank === 'best'));
const q03q04Providers = buildProviderStats(collectRateQuotes([q03, amTrackerRecords.find((r) => r.record_id === 'am-q-04')!]), q03q04);
check('tied providers are both marked most competitive (no fake winner)', q03q04Providers.filter((p) => p.isTop).length === 2);

const laneA = rateRec('rate-a', 'USD 1,000 / 40HC', { route: 'Shanghai → Los Angeles', carrier: 'Line A', type: 'shipping_line' });
const laneB = rateRec('rate-b', 'USD 1,200 / 40HC', { route: 'Shanghai → Los Angeles', carrier: 'Line B', type: 'shipping_line' });
const laneGroups = buildRateGroups(collectRateQuotes([laneA, laneB]));
check('same lane + equipment + currency forms one comparable group', laneGroups.length === 1 && laneGroups[0].comparable);
check('cheapest quote ranks best', laneGroups[0]?.peers[0]?.rank === 'best' && laneGroups[0]?.peers[0]?.amount === 1000);
check('20% more expensive quote gets +20%', Math.abs((laneGroups[0]?.peers[1]?.deltaPct ?? 0) - 20) < 0.001);
const laneProviders = buildProviderStats(collectRateQuotes([laneA, laneB]), laneGroups);
check('provider stats give the win to Line A', laneProviders.find((p) => p.provider === 'Line A')?.wins === 1);
check('provider stats do not give a win to Line B', laneProviders.find((p) => p.provider === 'Line B')?.wins === 0);
check('most competitive provider is Line A', laneProviders.find((p) => p.isTop)?.provider === 'Line A');

const eqA = rateRec('rate-eq-a', '20GP: USD 1,000', { route: 'Shanghai → Los Angeles' });
const eqB = rateRec('rate-eq-b', '40HC: USD 900', { route: 'Shanghai → Los Angeles' });
check('different equipment is never compared', buildRateGroups(collectRateQuotes([eqA, eqB])).length === 2);

const curA = rateRec('rate-cur-a', 'USD 1,000 / 40HC', { route: 'Shanghai → Los Angeles' });
const curB = rateRec('rate-cur-b', 'EUR 900 / 40HC', { route: 'Shanghai → Los Angeles' });
check('different currencies are never compared', buildRateGroups(collectRateQuotes([curA, curB])).length === 2);

const noLaneA = rateRec('rate-nl-a', 'USD 1,000 / 40HC');
const noLaneB = rateRec('rate-nl-b', 'USD 900 / 40HC');
check('quotes without a stated lane are not compared', buildRateGroups(collectRateQuotes([noLaneA, noLaneB])).length === 2);

const unrated = rateRec('rate-unrated', 'Rate on request / 40HC', { route: 'Shanghai → Los Angeles' });
const unratedGroups = buildRateGroups(collectRateQuotes([unrated]));
check('rate text without an amount stays visible but unrated', unratedGroups.length === 1 && unratedGroups[0].peers[0].rank === 'unrated');

/* --------------------------- companies directory --------------------------- */

check('companies directory has 50+ companies', COMPANIES.length >= 50);
check('company ids are unique', new Set(COMPANIES.map((c) => c.id)).size === COMPANIES.length);
check(
  'every company belongs to a known section',
  COMPANIES.every((c) => COMPANY_CATEGORIES.some((cat) => cat.id === c.category))
);
check('every section has at least one company', COMPANY_CATEGORIES.every((cat) => COMPANIES.some((c) => c.category === cat.id)));
check('every company has a 0-100 fit score', COMPANIES.every((c) => Number.isFinite(c.amFit) && c.amFit >= 0 && c.amFit <= 100));
check('every company has at least one fit reason', COMPANIES.every((c) => c.fitReasons.length > 0));
check('every company cites a source document', COMPANIES.every((c) => !!c.sourceDoc));
check('AM-assessed companies are 16', COMPANIES.filter((c) => c.fitSource === 'am_assessment').length === 16);
check(
  'AM-assessed scores match the assessment report',
  COMPANIES.find((c) => c.id === 'egs-packing')?.amFit === 77 &&
    COMPANIES.find((c) => c.id === 'wakalex')?.amFit === 75 &&
    COMPANIES.find((c) => c.id === 'cap-pet')?.amFit === 69 &&
    COMPANIES.find((c) => c.id === 'star-machine')?.amFit === 39 &&
    COMPANIES.find((c) => c.id === 'fecoam')?.amFit === 36
);
check(
  'every AM-assessed company keeps its wave',
  COMPANIES.filter((c) => c.fitSource === 'am_assessment').every((c) => !!c.amWave)
);
check(
  'researched company data cites an https source',
  COMPANIES.filter((c) => c.researchSources).every((c) => c.researchSources!.every((u) => u.startsWith('https://')))
);
check(
  'AM-assessed contacts only exist with researched sources',
  COMPANIES.filter((c) => c.fitSource === 'am_assessment' && (c.contact || c.website)).every(
    (c) => (c.researchSources?.length ?? 0) > 0
  )
);
check(
  'AM-assessed entries without research do not invent contacts',
  COMPANIES.filter((c) => c.fitSource === 'am_assessment' && !c.researchSources).every((c) => !c.contact && !c.website)
);
check(
  'each section is ranked by fit, not alphabetically',
  companiesByCategory().every((g) => g.companies.every((c, i) => i === 0 || g.companies[i - 1].amFit >= c.amFit))
);
check('top prospect excludes carriers and forwarders', topProspect()?.role === 'prospect');
check(
  'top prospect has the highest prospect score',
  topProspect()?.amFit === Math.max(...COMPANIES.filter((c) => c.role === 'prospect').map((c) => c.amFit))
);
check(
  'fit bands map correctly',
  fitBand(80) === 'very-high' && fitBand(75) === 'very-high' && fitBand(74) === 'high' && fitBand(60) === 'high' && fitBand(59) === 'medium' && fitBand(40) === 'medium' && fitBand(39) === 'low'
);

/* --------------------------- fertilizer section ---------------------------- */

check('fertilizer database has 21 companies', FERTILIZER_COMPANIES.length === 21);
check('fertilizer company ids are unique', new Set(FERTILIZER_COMPANIES.map((c) => c.id)).size === FERTILIZER_COMPANIES.length);
check(
  'fertilizer classifications match the brief',
  FERTILIZER_COMPANIES.filter((c) => c.classification === 'B').length === 4 &&
    FERTILIZER_COMPANIES.filter((c) => c.classification === 'A/B').length === 1 &&
    FERTILIZER_COMPANIES.filter((c) => c.classification === 'C').length === 10 &&
    FERTILIZER_COMPANIES.filter((c) => c.classification === 'D').length === 6
);
check('15 fertilizer companies are import-focused', importFocusedCount(FERTILIZER_COMPANIES) === 15);
check('all three fertilizer company groups are populated', fertilizerCompaniesByBucket().length === 3);
check(
  'every fertilizer company has an evidence line',
  FERTILIZER_COMPANIES.every((c) => c.evidence.length > 0 && c.location.length > 0 && c.products.length > 0)
);
check('fertilizer priority shortlist has 3 tiers', FERTILIZER_PRIORITIES.length === 3 && FERTILIZER_PRIORITIES.every((t) => t.companies.length > 0));
check('fertilizer product mapping has 5 families', FERTILIZER_PRODUCTS.length === 5 && FERTILIZER_PRODUCTS.every((p) => p.hs && p.targets.length > 0));
check(
  'origin matrix keeps the documented totals',
  FERTILIZER_ORIGINS.length === 2 && FERTILIZER_ORIGINS[0].totalUsdM === 369.04 && FERTILIZER_ORIGINS[1].totalUsdM === 45.3
);
check(
  'listed origin partners never exceed the total',
  FERTILIZER_ORIGINS.every((b) => b.rows.reduce((s, r) => s + r.valueUsdM, 0) <= b.totalUsdM)
);
check(
  'port profiles include the three gateways',
  FERTILIZER_PORTS.length === 3 &&
    ['EGALY', 'EGSOK', 'EGDAM'].every((code) => FERTILIZER_PORTS.some((p) => p.codes.includes(code)))
);
check('fertilizer sources are https', FERTILIZER_SOURCES.length === 9 && FERTILIZER_SOURCES.every((s) => s.url.startsWith('https://')));
check('fertilizer brief preserves the B/L reality check', FERTILIZER_CONTEXT.caveat.includes('Bill-of-Lading'));

check('China→Egypt rate table has 4 origin ports', FERTILIZER_FREIGHT_LANES.length === 4 && FERTILIZER_FREIGHT_LANES.every((l) => l.toAlexandria && l.toSokhna));
check('Qingdao → Alexandria range is preserved', FERTILIZER_FREIGHT_LANES.find((l) => l.id === 'qingdao')?.toAlexandria === 'USD 5,300–5,900');
check('Tianjin → Sokhna figure carries its low-sample warning', !!FERTILIZER_FREIGHT_LANES.find((l) => l.id === 'tianjin')?.caveat);
check(
  'freight basis excludes origin/destination charges',
  FERTILIZER_FREIGHT_BASIS.length === 3 && FERTILIZER_FREIGHT_BASIS.some((b) => b.includes('Excludes origin and destination'))
);
check('rate reading keeps the 3 comparison notes', FERTILIZER_FREIGHT_READING.length === 3);
check(
  'carrier shortlist has 6 ranked options',
  FERTILIZER_CARRIER_OPTIONS.length === 6 && new Set(FERTILIZER_CARRIER_OPTIONS.map((c) => c.rank)).size === 6
);
check(
  'carrier shortlist covers the named lines',
  ['CMA CGM', 'Evergreen', 'ONE', 'COSCO', 'Yang Ming', 'HMM'].every((n) => FERTILIZER_CARRIER_OPTIONS.some((c) => c.carrier === n))
);
check('AM priorities keep Sokhna first', FERTILIZER_AM_PRIORITIES.length === 3 && FERTILIZER_AM_PRIORITIES[0].use === 'Ain Sokhna');
check(
  'X-Press Feeders caveat is preserved',
  FERTILIZER_CARRIER_WARNING.includes('X-Press Feeders') && FERTILIZER_CARRIER_WARNING.includes('booking party')
);
check('freight indications carry an as-of date', FERTILIZER_FREIGHT_AS_OF.includes('2026'));

/* ------------------- research 2 + attached 2024 workbook ------------------ */

check('research 2 route notes cover Maersk and ONE', FERTILIZER_ROUTE_NOTES.length === 4 && ['Maersk', 'ONE'].every((c) => FERTILIZER_ROUTE_NOTES.some((r) => r.carrier === c)));
check('transit note keeps the 24-49 day band', FERTILIZER_TRANSIT_NOTE.includes('24–49'));
check(
  'quote checklist covers DTHC/VAT, free time and ACID',
  FERTILIZER_QUOTE_CHECKS.length === 3 &&
    /DTHC/.test(FERTILIZER_QUOTE_CHECKS[0].title) &&
    /free time/i.test(FERTILIZER_QUOTE_CHECKS[1].title) &&
    /ACID/.test(FERTILIZER_QUOTE_CHECKS[2].title)
);
check('attached workbook has 50 detailed quotes', FERTILIZER_BENCH_QUOTES.length === 50);
check('workbook quote ids are unique 1..50', new Set(FERTILIZER_BENCH_QUOTES.map((q) => q.id)).size === 50 && Math.min(...FERTILIZER_BENCH_QUOTES.map((q) => q.id)) === 1 && Math.max(...FERTILIZER_BENCH_QUOTES.map((q) => q.id)) === 50);
check('workbook quotes are all dated 2024', FERTILIZER_BENCH_QUOTES.every((q) => q.valid.startsWith('2024-')));
check('workbook quotes have positive amounts and transit', FERTILIZER_BENCH_QUOTES.every((q) => q.gp20 > 0 && q.gp40 > 0 && q.hq40 > 0 && q.transitDays > 0));
check(
  'workbook route averages match the summary sheet',
  (() => {
    const routes = benchmarkRoutes();
    const find = (pol: string, pod: string) => routes.find((r) => r.pol === pol && r.pod === pod);
    const qdSokhna = find('QINGDAO', 'Ain Sokhna (EGSOK)');
    const shAlex = find('SHANGHAI', 'Alexandria (EGALY)');
    const nbAlex = find('NINGBO', 'Alexandria (EGALY)');
    const shSokhna = find('SHANGHAI', 'Ain Sokhna (EGSOK)');
    const tjSokhna = find('TIANJIN', 'Ain Sokhna (EGSOK)');
    return (
      qdSokhna?.count === 2 && qdSokhna.avg20 === 3790 && qdSokhna.avg40hq === 4855 && qdSokhna.min40hq === 4590 && qdSokhna.max40hq === 5120 &&
      shAlex?.count === 16 && shAlex.avg40hq === 4578 && shAlex.min40hq === 3780 && shAlex.max40hq === 5722 &&
      nbAlex?.count === 7 && nbAlex.avg40hq === 4641 &&
      shSokhna?.count === 5 && shSokhna.avg40hq === 5014 &&
      tjSokhna?.avg20 === 3913
    );
  })()
);
check(
  'workbook line averages match the carrier sheet',
  (() => {
    const lines = benchmarkLines();
    const msk = lines.find((l) => l.carrier === 'MSK');
    const cosco = lines.find((l) => l.carrier === 'COSCO');
    const yml = lines.find((l) => l.carrier === 'YML');
    return msk?.count === 4 && msk.avg40hq === 3890 && cosco?.count === 9 && cosco.avg40hq === 4887 && yml?.count === 5 && yml.avg40hq === 4466;
  })()
);
check('workbook warnings are preserved', FERTILIZER_BENCH_WARNINGS.length === 5 && FERTILIZER_BENCH_WARNINGS.some((w) => w.includes('Bills of Lading')));
check('workbook general references are separated', FERTILIZER_BENCH_GENERAL_REFS.length === 3);
check('freight analysis documents the source conflicts', FERTILIZER_FREIGHT_ANALYSIS.length === 6 && FERTILIZER_FREIGHT_ANALYSIS.some((n) => n.includes('2024') && n.includes('2026')));

/* ------------------- MOA importer database merge -------------------------- */

check(
  'importer database merge counts',
  FERTILIZER_DB_MERGE.importerRows === 101 &&
    FERTILIZER_DB_MERGE.briefCompanies === 21 &&
    FERTILIZER_DB_MERGE.mergedDuplicates === 4 &&
    FERTILIZER_DB_MERGE.total === 118
);
check('merged fertilizer directory has 118 companies', ALL_FERTILIZER_COMPANIES.length === 118);
check('merged fertilizer directory has unique ids', new Set(ALL_FERTILIZER_COMPANIES.map((c) => c.id)).size === ALL_FERTILIZER_COMPANIES.length);
const normCompany = (s: string) => s.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
check(
  'merged fertilizer directory has no duplicate company names',
  new Set(ALL_FERTILIZER_COMPANIES.map((c) => normCompany(c.name))).size === ALL_FERTILIZER_COMPANIES.length
);
check(
  'overlapping entities are merged exactly once',
  ['evergrow', 'abu-qir', 'mopco', 'kima'].every(
    (id) => ALL_FERTILIZER_COMPANIES.filter((c) => c.id === id).length === 1
  )
);
const mergedEvergrow = ALL_FERTILIZER_COMPANIES.find((c) => c.id === 'evergrow');
check('merged Evergrow keeps AM tier and gains MOA class A', mergedEvergrow?.priorityTier === 1 && mergedEvergrow?.classification === 'A' && mergedEvergrow?.dataset === 'both');
check(
  'every importer row is represented once',
  ALL_FERTILIZER_COMPANIES.filter((c) => c.dataset === 'moa_db' || c.dataset === 'both').length === 101
);
check('all three merged buckets are populated', fertilizerCompaniesByBucket().length === 3);
check(
  'importer shortlist has 25 ranked rows with 1-5 scores',
  FERTILIZER_DB_SHORTLIST.length === 25 &&
    new Set(FERTILIZER_DB_SHORTLIST.map((s) => s.rank)).size === 25 &&
    FERTILIZER_DB_SHORTLIST.every((s) => Object.values(s.scores).every((n) => n >= 1 && n <= 5))
);

/* ------------------- research 2: public-evidence baseline ------------------ */

check('public-evidence research has 27 company entries', PUBLIC_EVIDENCE_COMPANIES.length === 27);
check(
  'public-evidence company ids are unique',
  new Set(PUBLIC_EVIDENCE_COMPANIES.map((c) => c.id)).size === PUBLIC_EVIDENCE_COMPANIES.length
);
check(
  'public-evidence classes match the document (0 A, 1 B, 8 C, 18 D)',
  PUBLIC_EVIDENCE_COMPANIES.filter((c) => c.classification === 'A').length === 0 &&
    PUBLIC_EVIDENCE_COMPANIES.filter((c) => c.classification === 'B').length === 1 &&
    PUBLIC_EVIDENCE_COMPANIES.filter((c) => c.classification === 'C').length === 8 &&
    PUBLIC_EVIDENCE_COMPANIES.filter((c) => c.classification === 'D').length === 18
);
check(
  'only Mediterranean Fertilizers is class B',
  PUBLIC_EVIDENCE_COMPANIES.filter((c) => c.classification === 'B').every((c) => c.id === 'mediterranean-fertilizers')
);
check(
  'every public-evidence company keeps role and evidence',
  PUBLIC_EVIDENCE_COMPANIES.every((c) => c.role.length > 0 && c.evidence.length > 0)
);
check('public-evidence companies do not invent Arabic names', PUBLIC_EVIDENCE_COMPANIES.every((c) => !c.nameAr));
check('import baseline has 12 HS lines', EGYPT_IMPORT_BASELINE_2024.length === 12);
check(
  'MOP is the largest baseline line',
  Math.max(...EGYPT_IMPORT_BASELINE_2024.map((r) => r.valueUsd)) ===
    EGYPT_IMPORT_BASELINE_2024.find((r) => r.id === 'mop')?.valueUsd
);
check(
  'MOP baseline value and weight are preserved',
  EGYPT_IMPORT_BASELINE_2024.find((r) => r.id === 'mop')?.valueUsd === 104206000 &&
    EGYPT_IMPORT_BASELINE_2024.find((r) => r.id === 'mop')?.quantityTonnes === 285426.4
);
check(
  'SOP value is preserved with quantity unverified',
  EGYPT_IMPORT_BASELINE_2024.find((r) => r.id === 'sop')?.valueUsd === 32168000 &&
    EGYPT_IMPORT_BASELINE_2024.find((r) => r.id === 'sop')?.quantityTonnes === null
);
check(
  'every baseline row has a positive value and a conclusion',
  EGYPT_IMPORT_BASELINE_2024.every((r) => r.valueUsd > 0 && r.conclusion.length > 0)
);
check(
  'HS 3105 origin matrix keeps the documented totals',
  HS3105_ORIGIN_2024.totalUsdM === 123.7 && HS3105_ORIGIN_2024.totalTonnes === 75630
);
check('HS 3105 origin shares never exceed 100%', HS3105_ORIGIN_2024.rows.reduce((s, r) => s + r.sharePct, 0) <= 100);
check(
  'HS 3105 origin matrix keeps the five surfaced countries',
  HS3105_ORIGIN_2024.rows.map((r) => r.country).join(',') === 'China,Spain,Russia,Chile,Jordan'
);
check(
  'product evidence keeps 16 product rows and no named A importer',
  PRODUCT_EVIDENCE_ROWS.length === 16 && PRODUCT_EVIDENCE_ROWS.every((r) => r.namedAClassImporter === 'None')
);
check(
  'product evidence keeps prospects and evidence for every row',
  PRODUCT_EVIDENCE_ROWS.every((r) => r.prospects.length > 0 && r.evidence.length > 0)
);
check(
  'priority prospect shortlist has 6 ranked rows',
  PRIORITY_PROSPECTS.length === 6 && new Set(PRIORITY_PROSPECTS.map((p) => p.rank)).size === 6
);
check('priority product lanes keep the 5 documented lanes', PRIORITY_PRODUCT_LANES.length === 5);
check('opportunity map has 6 lanes', OPPORTUNITY_LANES.length === 6);
check('public-evidence source register has 10 sources', PUBLIC_EVIDENCE_SOURCES.length === 10);
check(
  'operational conclusion refuses buyer/vessel claims',
  OPERATIONAL_CONCLUSION.includes('No reviewed record supports stating that a named Egyptian buyer uses bulk vessels')
);
check(
  'Volza aggregate counts are preserved',
  VOLZA_SUMMARY.shipments === 217 && VOLZA_SUMMARY.buyers === 35 && VOLZA_SUMMARY.suppliers === 55
);
check(
  'formatUsd keeps exact small values and millions',
  formatUsd(66372) === 'US$66,372' && formatUsd(104206000) === 'US$104.206m' && formatUsd(296200000) === 'US$296.2m'
);

/* ----------------- MAP / MKP supplier research (R1 + R2) ------------------ */

const normSupplier = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
check('supplier research has 46 unique company entries', FERTILIZER_SUPPLIERS.length === 46);
check(
  'supplier ids are unique',
  new Set(FERTILIZER_SUPPLIERS.map((s) => s.id)).size === FERTILIZER_SUPPLIERS.length
);
check(
  'supplier names are deduplicated (merged R1/R2 entries appear once)',
  new Set(FERTILIZER_SUPPLIERS.map((s) => normSupplier(s.name))).size === FERTILIZER_SUPPLIERS.length
);
check(
  'supplier tiers match the documented split (8 factories, 26 suppliers, 11 global, 1 unverified)',
  FERTILIZER_SUPPLIERS.filter((s) => s.tier === 'china_factory').length === 8 &&
    FERTILIZER_SUPPLIERS.filter((s) => s.tier === 'china_supplier').length === 26 &&
    FERTILIZER_SUPPLIERS.filter((s) => s.tier === 'global_producer').length === 11 &&
    FERTILIZER_SUPPLIERS.filter((s) => s.tier === 'historical_unverified').length === 1
);
check(
  'every supplier tier is in the declared order',
  FERTILIZER_SUPPLIERS.every((s) => SUPPLIER_TIER_ORDER.includes(s.tier))
);
check(
  'every supplier keeps a product, an assessment and its provenance',
  FERTILIZER_SUPPLIERS.every(
    (s) =>
      s.products.length > 0 &&
      s.assessment.length > 0 &&
      s.documentedIn.length > 0 &&
      s.documentedIn.every((d) => d === 'R1' || d === 'R2')
  )
);
check(
  'global and historical entries are outside China',
  FERTILIZER_SUPPLIERS.filter((s) => s.tier === 'global_producer' || s.tier === 'historical_unverified').every(
    (s) => s.country !== 'China'
  )
);
const huaRong = FERTILIZER_SUPPLIERS.filter((s) => s.id === 'shifang-hua-rong');
check(
  'Hua Rong is merged from both research parts with MAP and MKP',
  huaRong.length === 1 &&
    huaRong[0].documentedIn.join(',') === 'R1,R2' &&
    huaRong[0].products.some((p) => p.product === 'MAP') &&
    huaRong[0].products.some((p) => p.product === 'MKP')
);
const hanhao = FERTILIZER_SUPPLIERS.filter((s) => s.id === 'shijiazhuang-hanhao');
check(
  'Hanhao appears once with both MAP and MKP',
  hanhao.length === 1 &&
    hanhao[0].products.some((p) => p.product === 'MAP') &&
    hanhao[0].products.some((p) => p.product === 'MKP')
);
check(
  'Lomon, Star Grace and E-Zhong each appear exactly once',
  ['sichuan-lomon', 'star-grace', 'hubei-e-zhong'].every(
    (id) => FERTILIZER_SUPPLIERS.filter((s) => s.id === id).length === 1
  )
);
check('grade-confusion table has 4 product rows', GRADE_CONFUSION_ROWS.length === 4);
check('product-stage map has 3 manufacturing stages', PRODUCT_STAGE_MAP.length === 3);
check('contact priorities keep 3 tiers', CONTACT_PRIORITIES.length === 3 && CONTACT_PRIORITIES.every((t) => t.companies.length > 0));
check('shipping suitability has 4 cautions', SHIPPING_SUITABILITY.length === 4);
check('qualification checklist has 10 questions', QUALIFICATION_QUESTIONS.length === 10);
check('market-report watchlist is kept separate', MARKET_REPORT_WATCHLIST.length >= 5);
check(
  'Egypt link states that no supplier was documented as selling to Egypt',
  SUPPLIER_LINKS_TO_EGYPT.some((l) => l.includes('No Chinese or Israeli MAP/MKP supplier')) &&
    SUPPLIER_LINKS_TO_EGYPT.some((l) => l.includes('not Egypt'))
);

/* ---------------- MAP / MKP supplier workbook database -------------------- */

check(
  'supplier workbook has 45 unique companies with unique names',
  MAP_MKP_COMPANIES.length === 45 &&
    new Set(MAP_MKP_COMPANIES.map((c) => c.id)).size === 45 &&
    new Set(MAP_MKP_COMPANIES.map((c) => c.name)).size === 45
);
check(
  'supplier workbook split is 28 China + 17 global',
  MAP_MKP_COMPANIES.filter((c) => c.country === 'China').length === 28 &&
    MAP_MKP_COMPANIES.filter((c) => c.country !== 'China').length === 17
);
check(
  'supplier workbook class counts are A33 / B9 / C3',
  SUPPLIER_DB_META.classCounts.A === 33 && SUPPLIER_DB_META.classCounts.B === 9 && SUPPLIER_DB_META.classCounts.C === 3
);
check('every supplier has a product-matrix flag', MAP_MKP_COMPANIES.every((c) => c.productMatrix.length > 0));
check('every supplier has at least one evidence link', MAP_MKP_COMPANIES.every((c) => c.evidenceLinks.length > 0));
check(
  'all 126 source links are stored exactly once',
  (() => {
    const urls = new Set([
      ...MAP_MKP_COMPANIES.flatMap((c) => c.evidenceLinks),
      ...SUPPLIER_DB_GENERAL_SOURCES.map((s) => s.url),
    ]);
    return urls.size === SUPPLIER_DB_META.sourceRegisterLinks;
  })()
);
check(
  'Monband is documented as the Egypt-linked factory',
  !!MAP_MKP_COMPANIES.find((c) => c.name.includes('Monband'))?.exportMarkets?.includes('EGYPT')
);
check(
  'ANSJ lists Egypt as a served market',
  !!MAP_MKP_COMPANIES.find((c) => c.name.includes('Ansheng'))?.exportMarkets?.includes('EGYPT')
);
check(
  'Lifosa keeps the suspension red flag',
  /SUSPENDED/.test(MAP_MKP_COMPANIES.find((c) => c.name.includes('Lifosa'))?.notes ?? '')
);
check(
  'Nutrien keeps the Redwater closure flag',
  /Redwater/.test(MAP_MKP_COMPANIES.find((c) => c.name.includes('Nutrien'))?.notes ?? '')
);
check(
  'company grouping returns all three classes covering 45 companies',
  companiesByDbClass().length === 3 && companiesByDbClass().reduce((s, g) => s + g.companies.length, 0) === 45
);
check(
  'Egypt market fit keeps 8 MOA-registered buyers',
  EGYPT_MARKET_FIT.length === 8 && EGYPT_MARKET_FIT.some((r) => r.englishName.includes('Quesna Monband'))
);
check(
  'priority shortlist has 15 ranked suppliers starting with Monband',
  PRIORITY_SUPPLIERS.length === 15 &&
    new Set(PRIORITY_SUPPLIERS.map((p) => p.rank)).size === 15 &&
    PRIORITY_SUPPLIERS[0].company.includes('Monband')
);
check('trade data keeps 110 UN Comtrade rows', EGYPT_TRADE_DATA.length === 110);
check(
  'trade rows are 2022-2025 with positive values',
  EGYPT_TRADE_DATA.every((r) => r.year >= 2022 && r.year <= 2025 && (r.valueUsd ?? 0) > 0)
);
check(
  'trade key findings are kept in English and Arabic',
  EGYPT_TRADE_KEY_FINDINGS.english.length > 0 && EGYPT_TRADE_KEY_FINDINGS.arabic.length > 0
);
check(
  'ReadMe keeps 9 bilingual sections',
  SUPPLIER_DB_READ_ME.length === 9 && SUPPLIER_DB_READ_ME.every((s) => s.english.length > 0 && s.arabic.length > 0)
);
check('database highlights keep 5 entries', SUPPLIER_DB_HIGHLIGHTS.length === 5);

/* ------------------------------ global search ----------------------------- */

const alexHits = searchOpsynta('Alexandria');
check('global search finds the Alexandria location', alexHits.some((h) => h.kind === 'location' && h.title === 'Alexandria' && h.location?.lat === 31.2));
check('global search ranks exact location title first', alexHits[0]?.title === 'Alexandria' && alexHits[0]?.target === 'globe');
check('global search matches a port code (EGALY)', searchOpsynta('EGALY').some((h) => h.title === 'Alexandria'));
check('global search finds a live intelligence record', searchOpsynta('Reefer').some((h) => h.kind === 'record' && h.recordId));
check('global search finds a companies-directory entry', searchOpsynta('Egs').some((h) => h.kind === 'company' && h.target === 'companies'));
check('global search finds fertilizer companies', searchOpsynta('Evergrow').some((h) => h.kind === 'fertilizer' && h.target === 'fertilizer'));
check('global search finds the Egypt-linked Monband factory', searchOpsynta('Monband').some((h) => h.kind === 'supplier' && h.title.includes('Monband')));
check('global search deduplicates the same title across datasets', (() => {
  const hits = searchOpsynta('Evergrow');
  return hits.filter((h) => h.title.toLowerCase() === 'evergrow').length <= 1;
})());
check('global search returns nothing for no match', searchOpsynta('zzzzqqqq').length === 0);
check('global search requires at least 2 characters', searchOpsynta('E').length === 0);
check('global search caps results', searchOpsynta('China', 50).length <= 50);

/* --------------------------- Arabic / English UI -------------------------- */

const uiKeys = Object.keys(UI) as (keyof typeof UI)[];
check('localisation has 100+ UI keys', uiKeys.length >= 100);
check('every UI key has English and Arabic text', uiKeys.every((k) => !!UI[k].en.trim() && !!UI[k].ar.trim()));
check('default UI language is English', getLang() === 'en');
check('t returns English by default', t('globalView') === 'Overview');
setLang('ar');
check('setLang switches to Arabic', getLang() === 'ar');
check('t returns Arabic after switching', t('globalView') === 'النظرة التشغيلية' && t('navFertilizer') === 'واردات الأسمدة');
check('t substitutes variables', t('noSearchMatch', { q: 'Cairo' }) === 'لا توجد نتائج لـ «Cairo».');
setLang('en');
check('setLang switches back to English', getLang() === 'en' && t('globalView') === 'Overview');
check('brand is ROUTER in both languages', t('brand') === 'ROUTER' && UI.brand.ar === 'روتر');
check('premium pill copy is retired from the brand strings', !t('brandTitle').includes('Opsynta') && !t('premiumHint').includes('Opsynta'));

/* --------------------------- Google Sans font ------------------------------ */

{
  const fs = await import('node:fs');
  const candidates = ['Router Code/router-globe', 'Opsynta Code/opsynta-globe', 'router-globe', 'opsynta-globe', '.'];
  const root = candidates.find((p) => fs.existsSync(`${p}/public/fonts/GoogleSans.ttf`)) ?? candidates[0];
  const css = fs.readFileSync(`${root}/src/styles/global.css`, 'utf8');
  const main = fs.readFileSync(`${root}/src/main.tsx`, 'utf8');
  check('Google Sans font file is bundled in public/fonts', fs.existsSync(`${root}/public/fonts/GoogleSans.ttf`) && fs.statSync(`${root}/public/fonts/GoogleSans.ttf`).size > 1_000_000);
  check('@font-face declares Google Sans from the bundled file', css.includes("font-family: 'Google Sans'") && css.includes("/fonts/GoogleSans.ttf"));
  check('--font stack starts with Google Sans', /--font:\s*'Google Sans'/.test(css));
  check('Arabic RTL stack starts with Google Sans', css.includes("font-family: 'Google Sans', 'Segoe UI'"));
  check('Outfit fontsource is no longer imported', !main.includes('@fontsource/outfit'));
}

/* --------------------------- ROUTER prototype ----------------------------- */

{
  const candidates = routerStore.candidates();
  check('ROUTER candidates come from carrier/forwarder directory roles', candidates.length >= 3 && candidates.every((c) => c.role === 'carrier' || c.role === 'forwarder'));
  check('ROUTER seed requests are demo-labelled', routerStore.requests().length >= 2 && routerStore.requests().every((r) => r.isDemo));
  check(
    'ROUTER seed shipment legs resolve to gazetteer endpoints',
    routerStore.shipments().length >= 1 &&
      routerStore.shipments()[0].legs.every((l) => !l.fromId || !!GAZETTEER.find((g) => g.id === l.fromId))
  );
  check('exact gazetteer match works (Alexandria, Egypt)', matchGazetteerLocation('Alexandria, Egypt')?.id === 'EGALY');
  check('unknown location does not match (no invented coordinates)', matchGazetteerLocation('Nowhereville') === undefined);

  const markers = routerStore.partnerMarkers();
  check('partner markers exist only for exact matches', markers.length >= 1 && markers.length <= candidates.length);
  check(
    'every partner marker sits on its matched gazetteer entry',
    markers.every((m) => {
      const c = routerStore.candidateByKey(m.partnerKey ?? '');
      const g = GAZETTEER.find((x) => x.id === c?.matchedLocationId);
      return !!g && g.latitude === m.latitude && g.longitude === m.longitude;
    })
  );

  const chosen = candidates.slice(0, 2).map((c) => c.key);
  const created = routerStore.createInvitations('req-demo-001', chosen, {
    legScope: 'Qingdao → Alexandria',
    reason: 'Test manual selection',
  });
  check('invitations are created only for selected partners', created.length === 2 && created.every((i) => chosen.includes(i.partnerKey) && i.status === 'SENT'));
  check('no invitation is broadcast to unselected partners', routerStore.invitationsForRequest('req-demo-001').every((i) => chosen.includes(i.partnerKey)));

  const shipmentsBefore = routerStore.shipments().length;
  const first = created[0];
  check('accept-to-assess records ASSESSMENT_ACCEPTED', routerStore.respondToInvitation(first.id, 'accept_assess'));
  check(
    'assessment acceptance does not confirm execution or create shipments',
    routerStore.invitations().find((i) => i.id === first.id)?.status === 'ASSESSMENT_ACCEPTED' &&
      routerStore.shipments().length === shipmentsBefore &&
      routerStore.shipments().every((s) => s.legs.every((l) => l.id !== first.id))
  );
  check(
    'offer can be submitted after assessment acceptance',
    routerStore.respondToInvitation(first.id, 'offer', { amountLabel: '4,900', currency: 'USD', validity: '7 days' }) &&
      routerStore.invitations().find((i) => i.id === first.id)?.offer?.amountLabel === '4,900'
  );
  check('invalid duplicate transition is rejected', !routerStore.respondToInvitation(first.id, 'accept_assess'));

  const legs = routerStore.legRouteViews();
  check('leg routes exist for resolved endpoints only', legs.length >= 2 && legs.every((r) => r.kind === 'leg' && !!r.status));
  check('leg routes include planned/in-progress/at-risk semantics', legs.some((r) => r.status === 'IN_PROGRESS') && legs.some((r) => r.status === 'AT_RISK'));

  const newShipment = routerStore.createShipmentFromRequest('req-demo-002');
  check('shipment can be created from a qualified request', !!newShipment && newShipment.legs[0].status === 'PROPOSED');
  check(
    'confirming a leg drives derived shipment status',
    !!newShipment && routerStore.setLegStatus(newShipment.id, newShipment.legs[0].id, 'CONFIRMED') &&
      routerStore.shipment(newShipment.id)?.status === 'ACTIVE'
  );

  const beforeReq = routerStore.requests().length;
  const newReq = routerStore.createRequest({
    customerName: 'Test customer',
    originLabel: 'Qingdao',
    destinationLabel: 'Alexandria',
    cargo: 'Test cargo',
    serviceScope: 'Port-to-port',
  });
  check('createRequest adds a non-demo submitted request with resolved endpoints', !!newReq && routerStore.requests().length === beforeReq + 1 && newReq.status === 'SUBMITTED' && newReq.isDemo === false && newReq.polId === 'CNTAO' && newReq.podId === 'EGALY');
  const unresolvedReq = routerStore.createRequest({
    customerName: 'Test customer 2',
    originLabel: 'Nowhereville',
    destinationLabel: 'Alexandria',
    cargo: 'Test cargo 2',
    serviceScope: 'Port-to-port',
  });
  check('unresolved endpoints stay NEEDS_INFO without invented coordinates', !!unresolvedReq && unresolvedReq.status === 'NEEDS_INFO' && unresolvedReq.polId === undefined && unresolvedReq.podId === 'EGALY');
  check('incomplete request is rejected', routerStore.createRequest({ customerName: '', originLabel: 'Qingdao', destinationLabel: 'Alexandria', cargo: 'X', serviceScope: 'Y' }) === undefined);

  const roomId = routerStore.shipments()[0].id;
  check('internal room message is stored separately', routerStore.addMessage(roomId, 'internal', 'Internal test note') &&
    routerStore.roomMessages(roomId, true).some((m) => m.body === 'Internal test note') &&
    !routerStore.roomMessages(roomId, false).some((m) => m.body === 'Internal test note'));
  const doc = routerStore.addDocument(roomId, 'Test bill of lading (demo).pdf');
  check('room document metadata gets next version', !!doc && doc.version >= 2 && doc.status === 'UPLOADED');
}

/* ------------------------------ migrations -------------------------------- */

const v1: any = {
  version: 1,
  records: demo.records,
  sources: demo.sources,
  customLocations: [],
  savedAt: demo.savedAt,
};
const mig = migrateAppData(v1);
check('v1 document migrates', mig.ok && !!mig.data);
check('migrated schema_version is 2', mig.ok && mig.data?.schema_version === 2);
check(
  'migration adds verification:unverified to every record',
  mig.ok && Array.isArray(mig.data?.records) && mig.data.records.every((r: any) => r.verification && r.verification.status === 'unverified')
);

/* ------------------------------ invalid data ------------------------------- */

const bad: any = {
  version: 2,
  schema_version: 2,
  records: [{ record_id: 'x', subject: '', category: 'shipment', status: 'approved', confidence: 'explicit', payload: {}, created_at: 'nope' }],
  sources: [],
  customLocations: [],
};
check('invalid record is rejected', !validateAppData(bad).ok);

const badDup: any = {
  version: 2,
  schema_version: 2,
  records: [
    { record_id: 'x', subject: 'a', category: 'general_note', status: 'pending', confidence: 'low', payload: { note: 'n' }, created_at: '2026-01-01T00:00:00Z' },
    { record_id: 'x', subject: 'b', category: 'general_note', status: 'pending', confidence: 'low', payload: { note: 'n' }, created_at: '2026-01-01T00:00:00Z' },
  ],
  sources: [],
  customLocations: [],
};
check('duplicate record_id is rejected', !validateAppData(badDup).ok);

/* --------------------------- store import / verify ------------------------ */

const res = store.importJSON('not json');
check('importJSON rejects non-JSON', !res.ok);

const goodDoc: any = {
  version: 2,
  schema_version: 2,
  records: [
    {
      record_id: 'r-verify-1',
      category: 'country_intel',
      subject: 'Test country intel',
      country_code: 'EG',
      payload: { logistics_notes: 'Test note.' },
      source_id: 'src-1',
      created_at: new Date().toISOString(),
      status: 'approved',
      confidence: 'explicit',
    },
  ],
  sources: [
    { source_id: 'src-1', source_type: 'text', submitted_at: new Date().toISOString(), extraction_status: 'extracted', title: 't' },
  ],
  customLocations: [],
  savedAt: new Date().toISOString(),
};
const imp = store.importJSON(JSON.stringify(goodDoc));
check('valid import is accepted', imp.ok);
const rec = store.record('r-verify-1');
check('imported record exists', !!rec);
check('critical fields satisfied for country_intel', rec ? missingCriticalFields(rec).length === 0 : false);
const vr = store.verifyRecord('r-verify-1');
check('verifyRecord succeeds on approved complete record', vr.ok);
check('record verification is verified', store.record('r-verify-1')?.verification?.status === 'verified');
const uv = store.unverifyRecord('r-verify-1');
check('unverifyRecord succeeds', uv.ok);
check('record verification is unverified again', store.record('r-verify-1')?.verification?.status === 'unverified');

/* ------------------------------ summary ---------------------------------- */

console.log(`${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
