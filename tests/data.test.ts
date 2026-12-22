import { createDemoData } from '../src/data/demo';
import { migrateAppData } from '../src/services/migrations';
import { validateAppData, missingCriticalFields } from '../src/services/validation';
import { store } from '../src/services/store';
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
