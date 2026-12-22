import { createDemoData } from '../src/data/demo';
import { amTrackerRecords, amTrackerSource } from '../src/data/amTracker';
import { migrateAppData } from '../src/services/migrations';
import { validateAppData, missingCriticalFields } from '../src/services/validation';
import { store } from '../src/services/store';
import { buildProviderStats, buildRateGroups, collectRateQuotes, formatAmount } from '../src/services/rates';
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
