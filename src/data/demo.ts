/**
 * Demo prototype data (Section 15 of the spec).
 *
 * IMPORTANT: every record here is clearly labelled demo / illustrative content.
 * Nothing in this file represents verified operational shipments, real market
 * rankings or current maritime conditions. Its only purpose is to exercise the
 * globe, the input workflow, the accuracy controls and data responsiveness.
 *
 * Shipment dates are set relative to "today" at load time so the demo always
 * looks alive without pretending to be a real booking.
 */

import type { AppData, IntelligenceRecord, SourceRecord } from '../types';
import { SCHEMA_VERSION } from '../types';

const now = new Date();
function iso(offsetDays: number): string {
  const d = new Date(now.getTime() + offsetDays * 86400000);
  return d.toISOString().slice(0, 10);
}
function isoTs(offsetDays: number): string {
  const d = new Date(now.getTime() + offsetDays * 86400000);
  return d.toISOString();
}

const DEMO_SOURCE_ID = 'src-demo-001';

const demoSource: SourceRecord = {
  source_id: DEMO_SOURCE_ID,
  source_type: 'demo',
  title: 'Demo dataset (illustrative content only)',
  original_text_reference:
    'DEMO DATA — illustrative prototype records. Not verified operational information.',
  publisher_or_author: 'Opsynta prototype',
  submitted_at: isoTs(-1),
  extraction_status: 'demo',
  extracted_text: 'Demo dataset created at application start. All entries are illustrative only.',
};

const demoRecords: IntelligenceRecord[] = [
  /* ---- China — country logistics intelligence (spec Section 5 example) ---- */
  {
    record_id: 'rec-demo-cn-intel',
    isDemo: true,
    category: 'country_intel',
    subject: 'China — Logistics Intelligence (demo)',
    country_code: 'CN',
    payload: {
      preferred_carriers: ['COSCO', 'CMA CGM'],
      freight_insights: 'Competitive freight rates reported on Far East routes (demo value)',
      transit_time_insights: 'Best transit time reported: ~28 days Shanghai → West Med (demo value)',
      logistics_notes:
        'Demo note: capacity out of Shanghai tightens before Golden Week; verify with carriers before quoting.',
      registered_agents: 3,
    },
    geo: { country_code: 'CN' },
    source_id: DEMO_SOURCE_ID,
    publication_date: iso(-2),
    created_at: isoTs(-1),
    status: 'approved',
    confidence: 'source-reported',
    extraction_note: 'Illustrative demo intelligence. Not a verified market ranking or recommendation.',
    missing_fields: ['Verified rate benchmarks', 'Current agent count'],
  },

  /* ---- Active shipment: Port Said → Montreal (spec Section 4 example) ---- */
  {
    record_id: 'rec-demo-shipment-montreal',
    isDemo: true,
    category: 'shipment',
    subject: 'Montreal — Reefer arrivals (demo)',
    country_code: 'CA',
    related_location: 'CAMTR',
    payload: {
      commodity: 'Fresh Onions & Potatoes',
      mode: 'sea',
      pol: 'EGPSD',
      pod: 'CAMTR',
      shipping_line: 'Hapag-Lloyd',
      equipment_type: "40' Reefer",
      quantity: 2,
      status: 'In Transit',
      etd: iso(-12),
      eta: iso(9),
    },
    geo: { location_id: 'CAMTR', country_code: 'CA', latitude: 45.5, longitude: -73.55 },
    source_id: DEMO_SOURCE_ID,
    created_at: isoTs(-1),
    status: 'approved',
    confidence: 'source-reported',
    extraction_note: 'Illustrative demo shipment from the Phase 1 specification. Not a verified booking.',
    missing_fields: ['Booking reference', 'Weight'],
  },

  /* ---- Active shipment: Shanghai → Rotterdam ---- */
  {
    record_id: 'rec-demo-shipment-rotterdam',
    isDemo: true,
    category: 'shipment',
    subject: 'Rotterdam — Electronics arrivals (demo)',
    country_code: 'NL',
    related_location: 'NLRTM',
    payload: {
      commodity: 'Consumer Electronics',
      mode: 'sea',
      pol: 'CNSHA',
      pod: 'NLRTM',
      shipping_line: 'COSCO',
      equipment_type: '40HC',
      quantity: 3,
      status: 'In Transit',
      etd: iso(-6),
      eta: iso(22),
    },
    geo: { location_id: 'NLRTM', country_code: 'NL', latitude: 51.92, longitude: 4.48 },
    source_id: DEMO_SOURCE_ID,
    created_at: isoTs(-1),
    status: 'approved',
    confidence: 'source-reported',
    extraction_note: 'Illustrative demo shipment for the reference-image route. Not a verified booking.',
    missing_fields: ['Container numbers', 'Weight'],
  },

  /* ---- Active shipment: Alexandria → Chattogram ---- */
  {
    record_id: 'rec-demo-shipment-chattogram',
    isDemo: true,
    category: 'shipment',
    subject: 'Chattogram — General cargo arrivals (demo)',
    country_code: 'BD',
    related_location: 'BDCGP',
    payload: {
      commodity: 'General Cargo (textiles machinery)',
      mode: 'sea',
      pol: 'EGALY',
      pod: 'BDCGP',
      shipping_line: 'Evergreen',
      equipment_type: '20GP',
      quantity: 4,
      status: 'In Transit',
      etd: iso(-9),
      eta: iso(18),
    },
    geo: { location_id: 'BDCGP', country_code: 'BD', latitude: 22.33, longitude: 91.82 },
    source_id: DEMO_SOURCE_ID,
    created_at: isoTs(-1),
    status: 'approved',
    confidence: 'source-reported',
    extraction_note: 'Illustrative demo shipment covering the reference-image cities. Not a verified booking.',
    missing_fields: ['Shipping line confirmation'],
  },

  /* ---- Active air shipment: Cairo → Frankfurt ---- */
  {
    record_id: 'rec-demo-shipment-frankfurt',
    isDemo: true,
    category: 'shipment',
    subject: 'Frankfurt — Air freight arrivals (demo)',
    country_code: 'DE',
    related_location: 'AIR-FRA',
    payload: {
      commodity: 'Fresh Strawberries',
      mode: 'air',
      pol: 'AIR-CAI',
      pod: 'AIR-FRA',
      shipping_line: 'Lufthansa Cargo',
      weight: '2,400 kg',
      status: 'Departed',
      etd: iso(0),
      eta: iso(1),
    },
    geo: { location_id: 'AIR-FRA', country_code: 'DE', latitude: 50.03, longitude: 8.56 },
    source_id: DEMO_SOURCE_ID,
    created_at: isoTs(-1),
    status: 'approved',
    confidence: 'source-reported',
    extraction_note: 'Illustrative demo air shipment. Not a verified booking.',
    missing_fields: ['AWB number'],
  },

  /* ---- Maritime event: Strait of Hormuz (spec Section 6 example) ---- */
  {
    record_id: 'rec-demo-event-hormuz',
    isDemo: true,
    category: 'maritime_event',
    subject: 'Strait of Hormuz — Maritime Alert (demo)',
    payload: {
      event_type: 'Navigation disruption (demo)',
      description:
        'DEMO — illustrative alert used to test event markers and popups. This is not a statement that a disruption currently exists at the Strait of Hormuz.',
      affected_area: 'Strait of Hormuz',
      event_date: iso(-4),
      event_status: 'monitoring',
    },
    geo: { location_id: 'CHOKE-HORMUZ', latitude: 26.57, longitude: 56.25 },
    source_id: DEMO_SOURCE_ID,
    publication_date: iso(-3),
    created_at: isoTs(-1),
    last_updated: isoTs(-1),
    status: 'approved',
    confidence: 'source-reported',
    extraction_note: 'Illustrative example from the Phase 1 specification. Position: verified chokepoint coordinates.',
    missing_fields: ['Verified impact summary', 'Source name'],
  },

  /* ---- Port information note: Singapore ---- */
  {
    record_id: 'rec-demo-port-singapore',
    isDemo: true,
    category: 'port_info',
    subject: 'Singapore — Port information (demo)',
    country_code: 'SG',
    related_location: 'SGSIN',
    payload: {
      note: 'Demo port note: transshipment hub with frequent congestion windows at PSA berths (illustrative).',
    },
    geo: { location_id: 'SGSIN', country_code: 'SG', latitude: 1.29, longitude: 103.85 },
    source_id: DEMO_SOURCE_ID,
    created_at: isoTs(-1),
    status: 'approved',
    confidence: 'source-reported',
    extraction_note: 'Illustrative demo note.',
  },
];

/** The full demo dataset, used to seed the store on first run. */
export function createDemoData(): AppData {
  return {
    version: SCHEMA_VERSION,
    schema_version: SCHEMA_VERSION,
    records: demoRecords,
    sources: [demoSource],
    customLocations: [],
    savedAt: new Date().toISOString(),
  };
}
