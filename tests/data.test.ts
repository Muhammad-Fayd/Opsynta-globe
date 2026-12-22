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
import type { IntelligenceRecord, RateProviderType } from '../src/types';
import { STATUS_LABEL } from '../src/types';
import { GAZETTEER } from '../src/data/gazetteer';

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
