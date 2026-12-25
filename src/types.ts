/**
 * OPSYNTA Global Globe — Phase 1 data contracts.
 *
 * These types are the data-driven backbone of the dashboard. Visual components
 * never hardcode logistics information; they only render what the store holds.
 * The store is a local persistence adapter (localStorage) that can later be
 * swapped for an Opsynta Network API without touching the UI.
 *
 * Structure follows the suggested data contract in the Phase 1 specification
 * (Section 14) — countries, ports/locations, shipments, maritime events,
 * intelligence records and source records.
 */

/* ----------------------------------------------------------------------------
 * Shared enums / literal types
 * -------------------------------------------------------------------------- */

/** Information categories the extraction layer can classify input into. */
export type IntelCategory =
  | 'shipment'          // Active Shipments
  | 'country_intel'     // Country Logistics Intelligence
  | 'carrier_insight'   // Shipping Line / Airline Insights
  | 'port_info'         // Port Information
  | 'agent_network'     // Agent and Network Information
  | 'rates_transit'    // Freight Rates and Transit Times
  | 'maritime_event'    // Maritime Events and Disruptions
  | 'general_note';     // General Logistics Notes

export const CATEGORY_LABEL: Record<IntelCategory, string> = {
  shipment: 'Active Shipment',
  country_intel: 'Country Intelligence',
  carrier_insight: 'Carrier / Airline Insight',
  port_info: 'Port Information',
  agent_network: 'Agent / Network Info',
  rates_transit: 'Freight Rates & Transit',
  maritime_event: 'Maritime Event / Disruption',
  general_note: 'General Logistics Note',
};

/** Review / verification workflow statuses (Section 10 of the spec). */
export type RecordStatus =
  | 'pending'            // Pending Review
  | 'approved'           // Approved (published to the globe)
  | 'needs_location'     // Needs Location Review
  | 'needs_info'         // Needs Information
  | 'rejected'           // Rejected
  | 'archived';          // Archived

export const STATUS_LABEL: Record<RecordStatus, string> = {
  pending: 'Pending Review',
  approved: 'Approved',
  needs_location: 'Needs Location Review',
  needs_info: 'Needs Information',
  rejected: 'Rejected',
  archived: 'Archived',
};

/** Whether an extracted fact is explicit, attributed, or inferred. */
export type ConfidenceLevel = 'explicit' | 'source-reported' | 'inferred' | 'low';

export const CONFIDENCE_LABEL: Record<ConfidenceLevel, string> = {
  explicit: 'Explicitly stated',
  'source-reported': 'Attributed to source',
  inferred: 'Inferred by extraction',
  low: 'Low confidence',
};

export type TransportMode = 'sea' | 'air' | 'land' | 'unknown';

export type EventStatus = 'monitoring' | 'active' | 'resolved';

/* ----------------------------------------------------------------------------
 * Gazetteer — geographic reference data (Section 9: never invent coordinates)
 * -------------------------------------------------------------------------- */

export type LocationKind = 'port' | 'city' | 'chokepoint' | 'hub';

/** A verified reference location used to place markers and resolve geography. */
export interface GazetteerEntry {
  id: string;
  name: string;
  aliases?: string[];
  kind: LocationKind;
  /** ISO2 country code when known */
  country?: string;
  /** UN/LOCODE when this is a port (e.g. 'CAMTR' for Montreal) */
  code?: string;
  latitude: number;
  longitude: number;
}

/** A country as loaded from the world polygons file. */
export interface CountryEntry {
  code: string;      // ISO2
  name: string;      // ADMIN name
  aliases: string[];
  /** Polygon centroid for popup anchoring */
  latitude: number;
  longitude: number;
}

/* ----------------------------------------------------------------------------
 * Source records (Section 14) — provenance of everything on the globe
 * -------------------------------------------------------------------------- */

export type SourceType = 'text' | 'url' | 'pdf' | 'demo';

export interface SourceRecord {
  source_id: string;
  source_type: SourceType;
  /** First ~400 chars of the original submitted text (kept for review) */
  original_text_reference?: string;
  original_url?: string;
  /** File name / size of an uploaded PDF (the file itself stays on the user's machine) */
  original_file_reference?: string;
  title?: string;
  publisher_or_author?: string;
  publication_date?: string;   // ISO date if detected
  submitted_at: string;        // ISO timestamp
  extraction_status: 'extracted' | 'failed' | 'inaccessible' | 'demo';
  /** Full extracted text is kept in memory for the review modal; trimmed copy for persistence */
  extracted_text?: string;
}

/* ----------------------------------------------------------------------------
 * Intelligence record (Section 14) — the unified extracted item
 * -------------------------------------------------------------------------- */

/** Category-specific payload. Optional everywhere: incomplete records must not break the globe. */
export interface ShipmentPayload {
  commodity?: string;
  mode?: TransportMode;
  pol?: string;          // location id or code
  pod?: string;
  shipping_line?: string;
  equipment_type?: string; // e.g. "40' Reefer"
  quantity?: number;
  weight?: string;         // as provided, e.g. "18,500 kg"
  incoterm?: string;       // e.g. "FOB", "CPT (provisional)"
  status?: string;         // In Transit, Arrived, ...
  etd?: string;             // ISO date
  eta?: string;
}

export interface CountryIntelPayload {
  preferred_carriers?: string[];
  freight_insights?: string;       // e.g. "Competitive rates available (reported)"
  transit_time_insights?: string;
  logistics_notes?: string;
  registered_agents?: number;
}

export interface EventPayload {
  event_type?: string;      // Navigation disruption, port closure, ...
  description?: string;
  affected_area?: string;
  event_date?: string;
  event_status?: EventStatus;
  expiry_date?: string;
}

/** Who supplied a freight rate (only when the source actually says so). */
export type RateProviderType =
  | 'shipping_line'
  | 'airline'
  | 'agent'
  | 'freight_forwarder'
  | 'customer_source'
  | 'other';

export const RATE_PROVIDER_TYPES: RateProviderType[] = [
  'shipping_line',
  'airline',
  'agent',
  'freight_forwarder',
  'customer_source',
  'other',
];

export const RATE_PROVIDER_LABEL: Record<RateProviderType, string> = {
  shipping_line: 'Shipping line',
  airline: 'Airline',
  agent: 'Agent',
  freight_forwarder: 'Freight forwarder',
  customer_source: 'Customer / source',
  other: 'Other provider',
};

export interface RatesPayload {
  carrier?: string;
  provider_type?: RateProviderType; // who quoted the rate, when stated
  rate?: string;            // "USD 1,250 / 40ft"
  transit_time?: string;
  route?: string;            // "China (Shanghai) → East Mediterranean"
  scope_note?: string;      // preserved scope: which route/date the claim applies to
}

export interface AgentPayload {
  company?: string;
  contact?: string;
  location?: string;
}

export interface PortPayload {
  note?: string;
  restrictions?: string;
}

export interface NotePayload {
  note?: string;
}

export type CategoryPayload =
  | { category: 'shipment'; shipment: ShipmentPayload }
  | { category: 'country_intel'; country: CountryIntelPayload }
  | { category: 'maritime_event'; event: EventPayload }
  | { category: 'rates_transit'; rates: RatesPayload }
  | { category: 'agent_network'; agent: AgentPayload }
  | { category: 'port_info'; port: PortPayload }
  | { category: 'carrier_insight'; carrier: RatesPayload }
  | { category: 'general_note'; note: NotePayload };

/** Geographic placement proposed by the extractor / confirmed by the reviewer. */
export interface GeoBinding {
  /** Gazetteer entry id or country ISO code this record is pinned to */
  location_id?: string;
  country_code?: string;
  latitude?: number;
  longitude?: number;
  /** Set when the extractor could not safely resolve geography. */
  ambiguous?: boolean;
  /** Alternate candidates the user can pick from in review. */
  candidates?: GazetteerEntry[];
  note?: string;
}

export interface IntelligenceRecord {
  record_id: string;
  isDemo?: boolean;
  category: IntelCategory;
  subject: string;               // short title, e.g. "Montreal — Reefer arrivals"
  country_code?: string;
  related_location?: string;
  related_company?: string;
  /** Category-specific payload */
  payload: ShipmentPayload | CountryIntelPayload | EventPayload | RatesPayload | AgentPayload | PortPayload | NotePayload;
  /** Where this record sits on the globe (marker / country binding) */
  geo?: GeoBinding;
  source_id?: string;
  publication_date?: string;
  created_at: string;            // extraction date
  last_updated?: string;
  status: RecordStatus;
  confidence: ConfidenceLevel;
  /** Free-form note describing what the source actually said (scope preserved) */
  extraction_note?: string;
  /** Which fields could not be extracted, for the review stage */
  missing_fields?: string[];
  /** Explicit verification state (separate from the review status). */
  verification?: VerificationInfo;
}

/* ----------------------------------------------------------------------------
 * Verification — separate from approval (Section 10 of the spec).
 * A record's status drives publication; verification is an explicit,
 * separate human action on the record's critical fields.
 * -------------------------------------------------------------------------- */

/** Separate verification state. Approval (status === 'approved') does NOT
 *  imply verification: a record must be explicitly marked verified (or
 *  disputed) after the reviewer checks its critical fields. */
export type VerificationStatus = 'unverified' | 'verified' | 'disputed';

export interface VerificationInfo {
  status: VerificationStatus;
  verified_at?: string;
  verified_by?: string;
  basis?: string;
  note?: string;
}

export const VERIFICATION_STATUSES: VerificationStatus[] = ['unverified', 'verified', 'disputed'];

export const VERIFICATION_LABEL: Record<VerificationStatus, string> = {
  unverified: 'Unverified',
  verified: 'Verified',
  disputed: 'Disputed',
};

/* ----------------------------------------------------------------------------
 * The persisted application state (exported/imported as JSON)
 * -------------------------------------------------------------------------- */

/** Current data schema version (see src/services/migrations.ts). */
export const SCHEMA_VERSION = 2;

export interface AppData {
  version: number;
  schema_version: number;
  records: IntelligenceRecord[];
  sources: SourceRecord[];
  /** Gazetteer additions made through the UI (port_info approvals etc.) */
  customLocations: GazetteerEntry[];
  savedAt: string;
}

/* ----------------------------------------------------------------------------
 * Derived view models used by the globe (never stored directly)
 * -------------------------------------------------------------------------- */

export interface MarkerView {
  id: string;
  kind: 'destination' | 'info' | 'alert' | 'partner';
  label: string;
  latitude: number;
  longitude: number;
  recordIds: string[];       // underlying approved record ids
  mode?: TransportMode;
  country?: string;
  /** ROUTER partner candidate key when kind === 'partner'. */
  partnerKey?: string;
}

export interface RouteView {
  id: string;
  label: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  mode: TransportMode;
  recordId: string;
  /** ROUTER service-leg state when kind === 'leg' (planned/confirmed/...). */
  status?: string;
  kind?: 'shipment' | 'leg';
  /** ROUTER shipment id when kind === 'leg'. */
  shipmentId?: string;
}

/* ----------------------------------------------------------------------------
 * Interaction payloads for popups
 * -------------------------------------------------------------------------- */

export interface ShipmentPopupItem {
  recordId: string;
  isDemo?: boolean;
  commodity: string;
  mode: TransportMode;
  pol?: string;
  polLabel?: string;
  shippingLine?: string;
  equipment?: string;       // "2 × 40' Reefer"
  weight?: string;
  status?: string;
  eta?: string;
  confidence: ConfidenceLevel;
  sourceLabel?: string;
}

export interface CountryIntelItem {
  recordId: string;
  isDemo?: boolean;
  category: IntelCategory;
  subject: string;
  preferredCarriers?: string[];
  freightInsights?: string;
  transitInsights?: string;
  agentsCount?: number;
  notes?: string;
  /* rates / carrier / agent records surfaced in country popups */
  carrier?: string;
  rate?: string;
  transitTime?: string;
  route?: string;
  confidence: ConfidenceLevel;
  sourceLabel?: string;
  scopeNote?: string;
}

export interface EventPopupData {
  recordId: string;
  isDemo?: boolean;
  title: string;
  eventType: string;
  description: string;
  affectedArea: string;
  eventDate?: string;
  publicationDate?: string;
  sourceLabel?: string;
  lastUpdated?: string;
  status: EventStatus;
  confidence: ConfidenceLevel;
}

/* ----------------------------------------------------------------------------
 * Undo support (Section 11: simple correction & removal with undo)
 * -------------------------------------------------------------------------- */

export type UndoAction =
  | { type: 'record-remove'; description: string; record: IntelligenceRecord; previousStatus?: RecordStatus }
  | { type: 'record-archive'; description: string; record: IntelligenceRecord; previousStatus?: RecordStatus }
  | { type: 'record-resolve'; description: string; record: IntelligenceRecord; previousStatus?: RecordStatus }
  | { type: 'record-reject'; description: string; record: IntelligenceRecord; previousStatus?: RecordStatus }
  | { type: 'record-edit'; description: string; record: IntelligenceRecord }
  | { type: 'record-verify'; description: string; record: IntelligenceRecord };

export interface CommandResult {
  ok: boolean;
  message: string;
  /** When several records match a command, the user must pick one. */
  needsSelection?: { command: string; matches: IntelligenceRecord[] };
}
