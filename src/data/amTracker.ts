/**
 * AM Logistics — Weekly Shipment & RFQ Tracker (reporting period 11–17 Dec 2026).
 *
 * Transcribed from "AM Shipments Tracker.xlsx" (prepared by Mohamad Fayd).
 * Every fact below is taken directly from the workbook; nothing is inferred or
 * invented. Where the tracker does not provide a field (e.g. ETD/ETA, contact
 * person, phone or email) the field is simply left empty and listed in
 * `missing_fields`. The workbook contains no phone numbers, emails or contact
 * persons — only customer/source names, one airline mention, one rate-request
 * recipient and one address.
 *
 * Records are seeded once into the local store (see store.ts); afterwards they
 * behave like any other record (editable, archivable, clearable).
 */

import type { IntelligenceRecord, SourceRecord, VerificationInfo } from '../types';

export const AM_TRACKER_SOURCE_ID = 'src-am-tracker-2026-12-17';
const CREATED_AT = '2026-12-22T09:00:00.000Z';
const PUBLICATION_DATE = '2026-12-17';
const TRACKER_TITLE = 'AM Logistics | Weekly Shipment & RFQ Tracker (11–17 Dec 2026)';
const SOURCE_TAIL = 'Source: AM Logistics | Weekly Shipment & RFQ Tracker, reporting period 11–17 December 2026, prepared by Mohamad Fayd.';

const UNVERIFIED: VerificationInfo = { status: 'unverified' };

export const amTrackerSource: SourceRecord = {
  source_id: AM_TRACKER_SOURCE_ID,
  source_type: 'text',
  title: TRACKER_TITLE,
  publisher_or_author: 'Mohamad Fayd',
  original_file_reference: 'AM Shipments Tracker.xlsx',
  original_text_reference:
    'AM LOGISTICS | WEEKLY SHIPMENT & RFQ TRACKER — Reporting period: 11–17 December 2026 | Prepared by: Mohamad Fayd. 11 rows: RFQ-01..RFQ-06, Q-01..Q-05 + Read Me notes.',
  publication_date: PUBLICATION_DATE,
  submitted_at: CREATED_AT,
  extraction_status: 'extracted',
  extracted_text: [
    'AM LOGISTICS | WEEKLY SHIPMENT & RFQ TRACKER',
    'Reporting period: 11–17 December 2026 | Prepared by: Mohamad Fayd',
    'Columns: Ref. | Customer / Source | Commodity / Shipment | Origin | Destination | Volume / Weight | Incoterm / Mode | Current Status | Pending Action | Notes',
    'RFQ-01 | ONEMAR | Fresh Strawberries | Cairo (CAI), Egypt | Dakar (DSS), Senegal | 400 cartons × 3 kg | 1,200 kg gross | Air Freight | CPT (provisional) | Quotation received; under review | Clarify quoted amount, chargeable weight, airport code, surcharges; obtain alternative rates. | Initial quote received via Ethiopian Airlines; 72-hour transit was stated. CPT pending customer confirmation.',
    'RFQ-02 | Agro trade | Fresh Strawberries | Cairo (CAI), Egypt | Montreal (YUL), Canada | 500+ kg | Air Freight | Rate request sent to Rockit | Follow up for rate per chargeable kg, airline options, schedule, transit time and perishables acceptance. | Weight only provided; dimensions not specified.',
    'RFQ-03 | ONEMAR | Mixed cargo: DG + non-DG | Logan, Utah, USA (pickup) | Port of Los Angeles / Long Beach, USA | 9 pallets | 141 boxes | 6,450 lb (approx. 2,926 kg) | approx. 10.48 CBM | Sea Freight | Port options to be quoted | Shipment details prepared | Submit / follow up with Pricing for a separate quote via LA/Long Beach, including inland trucking from Logan. | 4 DG pallets: UN1170 Ethanol Solution, Class 3, PG II; 5 non-DG pallets. Treat as one booking containing DG and non-DG cargo, subject to carrier acceptance.',
    'RFQ-04 | ONEMAR | Mixed cargo: DG + non-DG | Logan, Utah, USA (pickup) | Port of Oakland, USA | 9 pallets | 141 boxes | 6,450 lb (approx. 2,926 kg) | approx. 10.48 CBM | Sea Freight | Port option to be quoted | Shipment details prepared | Submit / follow up with Pricing for a separate quote via Oakland, including inland trucking from Logan. | Same shipment as RFQ-03; alternative port quotation. DG documentation and carrier acceptance to be confirmed.',
    'RFQ-05 | ONEMAR | General cargo | Yoshikawa-shi, Saitama, Japan (pickup) | Tokyo / Yokohama, Japan (POL options) | 8 cartons | 200 kg | approx. 0.573 CBM | Sea Freight | EXW | Shipment details prepared | Submit / follow up with Pricing for pickup, origin handling, export clearance and ocean freight. | Destination address: C.3-4-8 Kiuri, Yoshikawa-shi, Saitama 342-0045, Japan. Destination charges to be shown separately.',
    'RFQ-06 | ONEMAR | Solar Panels | Shanghai, China | Port Sudan, Sudan | 1 × 40\' HQ | Sea Freight | FOB | Rate inquiry identified / pricing status to confirm | Confirm submission to Pricing and obtain ocean freight, routing, transit time and free-time options. | Suitable shipping line to be identified by Pricing; do not assume a carrier.',
    'Q-01 | WAKALEX | Rice | Nhava Sheva (INNSA), India | Ain Sokhna (EGSOK), Egypt | 20GP: USD 6,575 | 40HC: USD 7,915 | Sea Freight | Quotation reviewed; revalidation required | Recheck rate source and commercial validity; resolve duplicate quotation reference. | Same quotation reference also appeared with a different destination and different prices.',
    'Q-02 | WAKALEX | Rice | Nhava Sheva (INNSA), India | Alexandria (EGALY), Egypt | 20GP: USD 4,653 | 40HC: USD 4,976 | Sea Freight | Quotation reviewed; revalidation required | Recheck rate source and issue a distinct quotation reference if this is a separate offer. | Duplicate reference conflict with the Ain Sokhna version.',
    'Q-03 | WAKALEX | Onions & Potatoes | Port Said, Egypt | Montreal, Canada | Customer requirement: 2 × 40\' Reefer | Quoted: 1 × 40\' Reefer | USD 6,971 | Sea Freight | Quotation reviewed; clarification required | Confirm quantity, reefer settings, rate reference and all included/excluded charges. | Quoted amount was shown as Ocean Freight only; verify whether two containers are required.',
    'Q-04 | EGAST | Onions & Potatoes | Port Said, Egypt | Montreal, Canada | Customer requirement: 2 × 40\' Reefer | Quoted: 1 × 40\' Reefer | USD 6,971 | Sea Freight | Quotation reviewed; clarification required | Confirm quantity, reefer settings, rate reference and all included/excluded charges. | Quoted amount was shown as Ocean Freight only; verify whether two containers are required.',
    'Q-05 | EGAST | Oranges | Egypt (export origin to confirm) | Export destination to confirm | 20\' Reefer: USD 6,824 | 40\' Reefer: USD 9,535 | Sea Freight | Export | Quotation reviewed; routing correction required | Confirm actual export destination and obtain corrected Egypt-to-destination routing. | Quotation reviewed showed Shanghai (CNSHG) to Ain Sokhna (EGSOK), which does not match the stated Egyptian export movement.',
    '',
    'READ ME — TRACKER NOTES & STATUS DEFINITIONS',
    'Purpose: Consolidated tracker of shipment inquiries, quotation reviews, current status and pending actions for the reporting period 11–17 December 2026.',
    "Status accuracy: Statuses reflect the information available at the time of preparation. Where actual submission to Pricing was not confirmed, the tracker says 'prepared' or 'status to confirm' rather than 'sent'.",
    'RFQ-03 / RFQ-04: These are two alternative port quotation requests for the same USA shipment, not two separate physical shipments.',
    'DG cargo: The USA shipment contains 4 DG pallets and 5 non-DG pallets. It should be described as one shipment containing both DG and non-DG cargo, subject to carrier acceptance and correct DG documentation.',
    'Dakar airport: DSS is used for Blaise Diagne International Airport. Confirm the destination airport with the customer before final quotation.',
    'Montreal air shipment: Only gross weight (500+ kg) was provided. Dimensions were intentionally not added.',
    'Solar panels: The shipment is 1 × 40\' HQ, FOB, Shanghai to Port Sudan. Carrier and rate remain to be confirmed.',
    'Suggested update fields: Update Date Received, Date Sent to Pricing, Quotation Received, Customer Feedback and Final Outcome if you want to use this as a live tracker.',
  ].join('\n'),
};

export const amTrackerRecords: IntelligenceRecord[] = [
  /* ----------------------------- RFQ shipments ----------------------------- */
  {
    record_id: 'am-rfq-01',
    category: 'shipment',
    subject: 'RFQ-01 · ONEMAR — Fresh Strawberries Cairo (CAI) → Dakar (DSS)',
    country_code: 'SN',
    related_location: 'AIR-DSS',
    related_company: 'ONEMAR',
    payload: {
      commodity: 'Fresh Strawberries',
      mode: 'air',
      pol: 'AIR-CAI',
      pod: 'AIR-DSS',
      shipping_line: 'Ethiopian Airlines',
      equipment_type: '400 cartons × 3 kg',
      weight: '1,200 kg gross',
      incoterm: 'CPT (provisional)',
      status: 'Quotation received; under review',
    },
    geo: { location_id: 'AIR-DSS', country_code: 'SN', latitude: 14.67, longitude: -17.07 },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'approved',
    confidence: 'explicit',
    extraction_note:
      'Tracker ref RFQ-01. Air Freight | CPT (provisional). Pending action: Clarify quoted amount, chargeable weight, airport code, surcharges; obtain alternative rates. Notes: Initial quote received via Ethiopian Airlines; 72-hour transit was stated. CPT pending customer confirmation. Read Me note: DSS is Blaise Diagne International Airport — confirm the destination airport with the customer before final quotation. ' +
      SOURCE_TAIL,
    missing_fields: ['ETD', 'ETA', 'Chargeable weight', 'Quoted amount'],
    verification: UNVERIFIED,
  },
  {
    record_id: 'am-rfq-02',
    category: 'shipment',
    subject: 'RFQ-02 · Agro trade — Fresh Strawberries Cairo (CAI) → Montreal (YUL)',
    country_code: 'CA',
    related_location: 'AIR-YUL',
    related_company: 'Agro trade',
    payload: {
      commodity: 'Fresh Strawberries',
      mode: 'air',
      pol: 'AIR-CAI',
      pod: 'AIR-YUL',
      weight: '500+ kg',
      status: 'Rate request sent to Rockit',
    },
    geo: { location_id: 'AIR-YUL', country_code: 'CA', latitude: 45.47, longitude: -73.74 },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'approved',
    confidence: 'explicit',
    extraction_note:
      'Tracker ref RFQ-02. Air Freight. Pending action: Follow up for rate per chargeable kg, airline options, schedule, transit time and perishables acceptance. Notes: Weight only provided; dimensions not specified. Read Me note: only gross weight (500+ kg) was provided; dimensions were intentionally not added. ' +
      SOURCE_TAIL,
    missing_fields: ['ETD', 'ETA', 'Dimensions', 'Airline', 'Rate'],
    verification: UNVERIFIED,
  },
  {
    record_id: 'am-rfq-03',
    category: 'shipment',
    subject: 'RFQ-03 · ONEMAR — Mixed DG + non-DG cargo Logan, Utah → Los Angeles / Long Beach',
    country_code: 'US',
    related_location: 'USLAX',
    related_company: 'ONEMAR',
    payload: {
      commodity: 'Mixed cargo: DG + non-DG',
      mode: 'sea',
      pol: 'US-LOGAN',
      pod: 'USLAX',
      equipment_type: '9 pallets / 141 boxes',
      weight: '6,450 lb (approx. 2,926 kg) | approx. 10.48 CBM',
      status: 'Shipment details prepared',
    },
    geo: { location_id: 'USLAX', country_code: 'US', latitude: 33.74, longitude: -118.27 },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'approved',
    confidence: 'explicit',
    extraction_note:
      'Tracker ref RFQ-03. Sea Freight | port options to be quoted. Destination: Port of Los Angeles / Long Beach, USA (primary marker at Los Angeles USLAX; Long Beach USLGB is the alternative). Inland pickup: Logan, Utah, USA. Pending action: Submit / follow up with Pricing for a separate quote via LA/Long Beach, including inland trucking from Logan. Notes: 4 DG pallets: UN1170 Ethanol Solution, Class 3, PG II; 5 non-DG pallets. Treat as one booking containing DG and non-DG cargo, subject to carrier acceptance. Read Me note: RFQ-03 / RFQ-04 are two alternative port quotation requests for the same USA shipment, not two separate physical shipments. ' +
      SOURCE_TAIL,
    missing_fields: ['ETD', 'ETA', 'Carrier', 'DG documentation / carrier acceptance'],
    verification: UNVERIFIED,
  },
  {
    record_id: 'am-rfq-04',
    category: 'shipment',
    subject: 'RFQ-04 · ONEMAR — Mixed DG + non-DG cargo Logan, Utah → Oakland (alternative port)',
    country_code: 'US',
    related_location: 'USOAK',
    related_company: 'ONEMAR',
    payload: {
      commodity: 'Mixed cargo: DG + non-DG',
      mode: 'sea',
      pol: 'US-LOGAN',
      pod: 'USOAK',
      equipment_type: '9 pallets / 141 boxes',
      weight: '6,450 lb (approx. 2,926 kg) | approx. 10.48 CBM',
      status: 'Shipment details prepared',
    },
    geo: { location_id: 'USOAK', country_code: 'US', latitude: 37.8, longitude: -122.28 },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'approved',
    confidence: 'explicit',
    extraction_note:
      'Tracker ref RFQ-04. Sea Freight | port option to be quoted. Destination: Port of Oakland, USA. Inland pickup: Logan, Utah, USA. Pending action: Submit / follow up with Pricing for a separate quote via Oakland, including inland trucking from Logan. Notes: Same shipment as RFQ-03; alternative port quotation. DG documentation and carrier acceptance to be confirmed. Read Me note: RFQ-03 / RFQ-04 are two alternative port quotation requests for the same USA shipment, not two separate physical shipments. ' +
      SOURCE_TAIL,
    missing_fields: ['ETD', 'ETA', 'Carrier', 'DG documentation / carrier acceptance'],
    verification: UNVERIFIED,
  },
  {
    record_id: 'am-rfq-05',
    category: 'shipment',
    subject: 'RFQ-05 · ONEMAR — General cargo Yoshikawa (Saitama) → Tokyo / Yokohama',
    country_code: 'JP',
    related_location: 'JPTYO',
    related_company: 'ONEMAR',
    payload: {
      commodity: 'General cargo',
      mode: 'sea',
      pol: 'JP-YOSHIKAWA',
      pod: 'JPTYO',
      equipment_type: '8 cartons',
      weight: '200 kg (approx. 0.573 CBM)',
      incoterm: 'EXW',
      status: 'Shipment details prepared',
    },
    geo: {
      location_id: 'JPTYO',
      country_code: 'JP',
      latitude: 35.62,
      longitude: 139.78,
      note: 'Origin pickup: Yoshikawa-shi, Saitama, Japan. Destination address: C.3-4-8 Kiuri, Yoshikawa-shi, Saitama 342-0045, Japan. POL options: Tokyo / Yokohama.',
    },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'approved',
    confidence: 'explicit',
    extraction_note:
      'Tracker ref RFQ-05. Sea Freight | EXW. Origin: Yoshikawa-shi, Saitama, Japan (pickup). Destination: Tokyo / Yokohama, Japan (POL options; primary marker at Tokyo JPTYO, alternative Yokohama JPYOK). Pending action: Submit / follow up with Pricing for pickup, origin handling, export clearance and ocean freight. Notes: Destination address: C.3-4-8 Kiuri, Yoshikawa-shi, Saitama 342-0045, Japan. Destination charges to be shown separately. ' +
      SOURCE_TAIL,
    missing_fields: ['ETD', 'ETA', 'Carrier', 'Rate'],
    verification: UNVERIFIED,
  },
  {
    record_id: 'am-rfq-06',
    category: 'shipment',
    subject: 'RFQ-06 · ONEMAR — Solar Panels Shanghai → Port Sudan',
    country_code: 'SD',
    related_location: 'SDPZU',
    related_company: 'ONEMAR',
    payload: {
      commodity: 'Solar Panels',
      mode: 'sea',
      pol: 'CNSHA',
      pod: 'SDPZU',
      equipment_type: "40' HQ",
      quantity: 1,
      incoterm: 'FOB',
      status: 'Rate inquiry identified / pricing status to confirm',
    },
    geo: { location_id: 'SDPZU', country_code: 'SD', latitude: 19.62, longitude: 37.23 },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'approved',
    confidence: 'explicit',
    extraction_note:
      'Tracker ref RFQ-06. Sea Freight | FOB. Pending action: Confirm submission to Pricing and obtain ocean freight, routing, transit time and free-time options. Notes: Suitable shipping line to be identified by Pricing; do not assume a carrier. Read Me note: the shipment is 1 × 40\' HQ, FOB, Shanghai to Port Sudan. Carrier and rate remain to be confirmed. ' +
      SOURCE_TAIL,
    missing_fields: ['ETD', 'ETA', 'Carrier', 'Rate'],
    verification: UNVERIFIED,
  },

  /* ------------------------- Quotation reviews (Q) ------------------------- */
  {
    record_id: 'am-q-01',
    category: 'rates_transit',
    subject: 'Q-01 · WAKALEX — Rice Nhava Sheva → Ain Sokhna (quotation)',
    country_code: 'EG',
    related_location: 'EGSOK',
    related_company: 'WAKALEX',
    payload: {
      provider_type: 'customer_source',
      rate: '20GP: USD 6,575 | 40HC: USD 7,915',
      route: 'Nhava Sheva (INNSA), India → Ain Sokhna (EGSOK), Egypt',
      scope_note: 'Sea Freight quotation. Status: Quotation reviewed; revalidation required.',
    },
    geo: { location_id: 'EGSOK', country_code: 'EG', latitude: 29.62, longitude: 32.35 },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'approved',
    confidence: 'explicit',
    extraction_note:
      'Tracker ref Q-01. Customer/Source: WAKALEX. Commodity: Rice. Origin: Nhava Sheva (INNSA), India. Destination: Ain Sokhna (EGSOK), Egypt. Mode: Sea Freight. Pending action: Recheck rate source and commercial validity; resolve duplicate quotation reference. Notes: Same quotation reference also appeared with a different destination and different prices. ' +
      SOURCE_TAIL,
    missing_fields: ['Carrier', 'Transit time'],
    verification: UNVERIFIED,
  },
  {
    record_id: 'am-q-02',
    category: 'rates_transit',
    subject: 'Q-02 · WAKALEX — Rice Nhava Sheva → Alexandria (quotation)',
    country_code: 'EG',
    related_location: 'EGALY',
    related_company: 'WAKALEX',
    payload: {
      provider_type: 'customer_source',
      rate: '20GP: USD 4,653 | 40HC: USD 4,976',
      route: 'Nhava Sheva (INNSA), India → Alexandria (EGALY), Egypt',
      scope_note: 'Sea Freight quotation. Status: Quotation reviewed; revalidation required.',
    },
    geo: { location_id: 'EGALY', country_code: 'EG', latitude: 31.2, longitude: 29.89 },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'approved',
    confidence: 'explicit',
    extraction_note:
      'Tracker ref Q-02. Customer/Source: WAKALEX. Commodity: Rice. Origin: Nhava Sheva (INNSA), India. Destination: Alexandria (EGALY), Egypt. Mode: Sea Freight. Pending action: Recheck rate source and issue a distinct quotation reference if this is a separate offer. Notes: Duplicate reference conflict with the Ain Sokhna version. ' +
      SOURCE_TAIL,
    missing_fields: ['Carrier', 'Transit time'],
    verification: UNVERIFIED,
  },
  {
    record_id: 'am-q-03',
    category: 'rates_transit',
    subject: 'Q-03 · WAKALEX — Onions & Potatoes Port Said → Montreal (quotation)',
    country_code: 'CA',
    related_location: 'CAMTR',
    related_company: 'WAKALEX',
    payload: {
      provider_type: 'customer_source',
      rate: "Customer requirement: 2 × 40' Reefer | Quoted: 1 × 40' Reefer | USD 6,971",
      route: 'Port Said (EGPSD), Egypt → Montreal (CAMTR), Canada',
      scope_note: 'Sea Freight quotation; quoted amount shown as Ocean Freight only. Status: Quotation reviewed; clarification required.',
    },
    geo: { location_id: 'CAMTR', country_code: 'CA', latitude: 45.5, longitude: -73.55 },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'approved',
    confidence: 'explicit',
    extraction_note:
      'Tracker ref Q-03. Customer/Source: WAKALEX. Commodity: Onions & Potatoes. Origin: Port Said, Egypt. Destination: Montreal, Canada. Mode: Sea Freight. Pending action: Confirm quantity, reefer settings, rate reference and all included/excluded charges. Notes: Quoted amount was shown as Ocean Freight only; verify whether two containers are required. ' +
      SOURCE_TAIL,
    missing_fields: ['Carrier', 'Transit time', 'Included/excluded charges'],
    verification: UNVERIFIED,
  },
  {
    record_id: 'am-q-04',
    category: 'rates_transit',
    subject: 'Q-04 · EGAST — Onions & Potatoes Port Said → Montreal (quotation)',
    country_code: 'CA',
    related_location: 'CAMTR',
    related_company: 'EGAST',
    payload: {
      provider_type: 'customer_source',
      rate: "Customer requirement: 2 × 40' Reefer | Quoted: 1 × 40' Reefer | USD 6,971",
      route: 'Port Said (EGPSD), Egypt → Montreal (CAMTR), Canada',
      scope_note: 'Sea Freight quotation; quoted amount shown as Ocean Freight only. Status: Quotation reviewed; clarification required.',
    },
    geo: { location_id: 'CAMTR', country_code: 'CA', latitude: 45.5, longitude: -73.55 },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'approved',
    confidence: 'explicit',
    extraction_note:
      'Tracker ref Q-04. Customer/Source: EGAST. Commodity: Onions & Potatoes. Origin: Port Said, Egypt. Destination: Montreal, Canada. Mode: Sea Freight. Pending action: Confirm quantity, reefer settings, rate reference and all included/excluded charges. Notes: Quoted amount was shown as Ocean Freight only; verify whether two containers are required. ' +
      SOURCE_TAIL,
    missing_fields: ['Carrier', 'Transit time', 'Included/excluded charges'],
    verification: UNVERIFIED,
  },
  {
    record_id: 'am-q-05',
    category: 'rates_transit',
    subject: 'Q-05 · EGAST — Oranges Egypt → destination to confirm (quotation)',
    country_code: 'EG',
    related_company: 'EGAST',
    payload: {
      provider_type: 'customer_source',
      rate: "20' Reefer: USD 6,824 | 40' Reefer: USD 9,535",
      route: 'Egypt (export origin to confirm) → export destination to confirm',
      scope_note: 'Sea Freight / Export quotation reviewed; routing correction required.',
    },
    geo: {
      country_code: 'EG',
      ambiguous: true,
      note: 'Export origin Egypt to confirm; export destination to confirm. Quoted routing showed Shanghai (CNSHG) to Ain Sokhna (EGSOK), which does not match the stated Egyptian export movement.',
    },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'approved',
    confidence: 'explicit',
    extraction_note:
      'Tracker ref Q-05. Customer/Source: EGAST. Commodity: Oranges. Origin: Egypt (export origin to confirm). Destination: export destination to confirm. Mode: Sea Freight | Export. Pending action: Confirm actual export destination and obtain corrected Egypt-to-destination routing. Notes: Quotation reviewed showed Shanghai (CNSHG) to Ain Sokhna (EGSOK), which does not match the stated Egyptian export movement. ' +
      SOURCE_TAIL,
    missing_fields: ['Export origin port', 'Export destination port', 'Carrier', 'Transit time'],
    verification: UNVERIFIED,
  },

  /* ---------------------- Carriers & named parties ------------------------ */
  {
    record_id: 'am-carrier-ethiopian-airlines',
    category: 'carrier_insight',
    subject: 'Ethiopian Airlines — Cairo (CAI) → Dakar (DSS) air quote (RFQ-01)',
    country_code: 'SN',
    related_company: 'Ethiopian Airlines',
    payload: {
      carrier: 'Ethiopian Airlines',
      provider_type: 'airline',
      transit_time: '72 hours (stated)',
      route: 'Cairo (CAI), Egypt → Dakar (DSS), Senegal',
      scope_note: 'Initial quote received via Ethiopian Airlines for RFQ-01 (ONEMAR, Fresh Strawberries). Quoted amount not stated in the tracker; CPT pending customer confirmation.',
    },
    geo: { location_id: 'AIR-DSS', country_code: 'SN', latitude: 14.67, longitude: -17.07 },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'approved',
    confidence: 'explicit',
    extraction_note:
      'Tracker ref RFQ-01 (Notes): Initial quote received via Ethiopian Airlines; 72-hour transit was stated. CPT pending customer confirmation. Pending action: Clarify quoted amount, chargeable weight, airport code, surcharges; obtain alternative rates. ' +
      SOURCE_TAIL,
    missing_fields: ['Quoted amount'],
    verification: UNVERIFIED,
  },
  {
    record_id: 'am-party-onemar',
    category: 'agent_network',
    subject: 'ONEMAR — Customer / source (contact details missing)',
    related_company: 'ONEMAR',
    payload: { company: 'ONEMAR' },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'needs_info',
    confidence: 'explicit',
    extraction_note:
      'Customer/source named in the tracker, refs RFQ-01, RFQ-03, RFQ-04, RFQ-05 and RFQ-06 (Air/Sea Freight inquiries). The tracker does not include a contact person, phone number, email address, physical address or location for ONEMAR. ' +
      SOURCE_TAIL,
    missing_fields: ['Contact person', 'Phone', 'Email', 'Address', 'Location'],
    verification: UNVERIFIED,
  },
  {
    record_id: 'am-party-agro-trade',
    category: 'agent_network',
    subject: 'Agro trade — Customer / source (contact details missing)',
    related_company: 'Agro trade',
    payload: { company: 'Agro trade' },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'needs_info',
    confidence: 'explicit',
    extraction_note:
      'Customer/source named in the tracker, ref RFQ-02 (Fresh Strawberries, Cairo CAI → Montreal YUL, Air Freight). The tracker does not include a contact person, phone number, email address, physical address or location for Agro trade. ' +
      SOURCE_TAIL,
    missing_fields: ['Contact person', 'Phone', 'Email', 'Address', 'Location'],
    verification: UNVERIFIED,
  },
  {
    record_id: 'am-party-wakalex',
    category: 'agent_network',
    subject: 'WAKALEX — Customer / source (contact details missing)',
    related_company: 'WAKALEX',
    payload: { company: 'WAKALEX' },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'needs_info',
    confidence: 'explicit',
    extraction_note:
      'Customer/source named in the tracker, refs Q-01, Q-02 and Q-03 (Rice and Onions & Potatoes quotations). The tracker does not include a contact person, phone number, email address, physical address or location for WAKALEX. ' +
      SOURCE_TAIL,
    missing_fields: ['Contact person', 'Phone', 'Email', 'Address', 'Location'],
    verification: UNVERIFIED,
  },
  {
    record_id: 'am-party-egast',
    category: 'agent_network',
    subject: 'EGAST — Customer / source (contact details missing)',
    related_company: 'EGAST',
    payload: { company: 'EGAST' },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'needs_info',
    confidence: 'explicit',
    extraction_note:
      'Customer/source named in the tracker, refs Q-04 and Q-05 (Onions & Potatoes and Oranges quotations). The tracker does not include a contact person, phone number, email address, physical address or location for EGAST. ' +
      SOURCE_TAIL,
    missing_fields: ['Contact person', 'Phone', 'Email', 'Address', 'Location'],
    verification: UNVERIFIED,
  },
  {
    record_id: 'am-party-rockit',
    category: 'agent_network',
    subject: 'Rockit — Rate request recipient (contact details missing)',
    related_company: 'Rockit',
    payload: { company: 'Rockit' },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'needs_info',
    confidence: 'explicit',
    extraction_note:
      'Named in tracker ref RFQ-02 (Current Status: "Rate request sent to Rockit") for Agro trade\'s Cairo (CAI) → Montreal (YUL) air freight inquiry. The tracker does not state what type of provider Rockit is and does not include any contact person, phone number, email address or location. ' +
      SOURCE_TAIL,
    missing_fields: ['Contact person', 'Phone', 'Email', 'Address', 'Location', 'Provider type'],
    verification: UNVERIFIED,
  },

  /* ---------------------------- Tracker notes ----------------------------- */
  {
    record_id: 'am-note-tracker',
    category: 'general_note',
    subject: 'AM Tracker — Reporting notes & status definitions (11–17 Dec 2026)',
    payload: {
      note:
        'Reporting period 11–17 December 2026; prepared by Mohamad Fayd. Statuses reflect information available at preparation: "prepared" or "status to confirm" where Pricing submission was not confirmed. RFQ-03 / RFQ-04 are alternative port quotations for the same USA shipment, not two shipments. USA shipment: 4 DG pallets (UN1170 Ethanol Solution, Class 3, PG II) + 5 non-DG pallets — one booking subject to carrier acceptance. DSS = Blaise Diagne International Airport (confirm first). Montreal air: gross weight only (500+ kg). Solar panels: 1 × 40\' HQ, FOB, Shanghai → Port Sudan; carrier/rate TBC.',
    },
    source_id: AM_TRACKER_SOURCE_ID,
    publication_date: PUBLICATION_DATE,
    created_at: CREATED_AT,
    last_updated: CREATED_AT,
    status: 'approved',
    confidence: 'explicit',
    extraction_note:
      'Read Me sheet (verbatim items): Purpose — consolidated tracker of shipment inquiries, quotation reviews, current status and pending actions for 11–17 December 2026. Status accuracy — statuses reflect information available at preparation; where submission to Pricing was not confirmed the tracker says "prepared" or "status to confirm" rather than "sent". RFQ-03 / RFQ-04 — two alternative port quotation requests for the same USA shipment, not two separate physical shipments. DG cargo — 4 DG pallets and 5 non-DG pallets; one shipment with both DG and non-DG cargo, subject to carrier acceptance and correct DG documentation. Dakar airport — DSS is Blaise Diagne International Airport; confirm destination airport with the customer before final quotation. Montreal air shipment — only gross weight (500+ kg) provided; dimensions intentionally not added. Solar panels — 1 × 40\' HQ, FOB, Shanghai to Port Sudan; carrier and rate remain to be confirmed. Suggested update fields — Date Received, Date Sent to Pricing, Quotation Received, Customer Feedback, Final Outcome. ' +
      SOURCE_TAIL,
    missing_fields: ['Suggested update fields not present in tracker'],
    verification: UNVERIFIED,
  },
];
