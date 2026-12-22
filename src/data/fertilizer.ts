/**
 * Fertilizer import intelligence.
 *
 * Transcribed from the AM research brief supplied by the user (Dec 2026):
 * Egyptian fertilizer company database, product-to-prospect mapping,
 * country-of-origin trade data, priority buyer shortlist, port and cargo
 * profiles, and the source register.
 *
 * HONESTY RULE: the brief states that paywalled customs / Bill of Lading
 * databases (Volza, ImportGenius, Panjiva, Trademo, Nafeza) were NOT accessed.
 * Nothing here claims shipment counts, tonnage per buyer or private buyer
 * emails. Each company keeps its documented evidence AND its data gap.
 * Trade figures are UN Comtrade / WITS / OEC / Trading Economics baselines as
 * cited in the brief - they were not re-fetched or audited by this app.
 */

import {
  FERTILIZER_DB_SHORTLIST,
  FERTILIZER_IMPORTERS,
  IMPORTERS_DB_META,
  type FertilizerImporter,
} from './fertilizerImporters';

export { FERTILIZER_DB_SHORTLIST, IMPORTERS_DB_META };
export type { FertilizerImporter };

export type FertClass = 'A' | 'A/B' | 'B' | 'C' | 'D';
export type FertBucket = 'importer_verified' | 'importer_potential' | 'local_supply';

export const FERT_CLASS_LABEL: Record<FertClass, string> = {
  A: 'A · Confirmed importer',
  'A/B': 'A/B · Trade lead',
  B: 'B · Verified sourcing',
  C: 'C · Potential importer',
  D: 'D · Local manufacturer',
};

export const FERT_CLASS_DESC: Record<FertClass, string> = {
  A: 'Confirmed direct importer: a customs or MOA registration record establishes company + product + foreign origin.',
  'A/B': 'Active trade lead with a documented procurement inquiry - no B/L confirmation.',
  B: 'Documented international sourcing or imported raw materials - no shipment record public.',
  C: 'Registered importer / buyer profile - volumes not publicly verified.',
  D: 'Local manufacturer or exporter - low priority for import freight.',
};

export const FERT_CLASS_ORDER: FertClass[] = ['A', 'A/B', 'B', 'C', 'D'];

export interface FertilizerCompany {
  id: string;
  name: string;
  location: string;
  category: string;
  products: string;
  classification: FertClass;
  bucket: FertBucket;
  /** From the brief's Tier 1/2/3 shortlist, when listed. */
  priorityTier?: 1 | 2 | 3;
  evidence: string;
  /** What is NOT publicly verified - kept from the brief. */
  gap?: string;
  /* --- optional fields from the MOA importer database (2024–2026) --- */
  nameAr?: string;
  website?: string;
  email?: string;
  phone?: string;
  linkedin?: string;
  /** Country of origin evidenced in the source. */
  origin?: string;
  supplier?: string;
  port?: string;
  evidenceDate?: string;
  evidenceType?: string;
  notes?: string;
  /** Which supplied dataset this entry comes from. */
  dataset?: 'am_brief' | 'moa_db' | 'both';
}

export const FERT_BUCKETS: { id: FertBucket; label: string; description: string }[] = [
  {
    id: 'importer_verified',
    label: 'Verified sourcing & active leads',
    description: 'Companies with documented imported raw materials or an active procurement inquiry (A/B, B).',
  },
  {
    id: 'importer_potential',
    label: 'Potential importers & buyers',
    description: 'Registered importers / buyers whose shipment volumes are not publicly verified (C).',
  },
  {
    id: 'local_supply',
    label: 'Local manufacturers & exporters',
    description: 'Egyptian producers and net exporters - low priority for import freight (D).',
  },
];

export const FERTILIZER_CONTEXT = {
  title: 'Why the opportunity is in deficit imports',
  body:
    'Egypt is a net exporter of nitrogen fertilizers (USD 1.67B of HS 3102 in 2024, mainly urea and AN), yet it imported USD 369.04M of all fertilizers in 2025. Nitrogen import pitches to mega-producers such as Abu Qir or MOPCO waste sales cycles; the freight opportunity sits in deficit imports: potash (MOP/SOP), specialty and water-soluble phosphates (MAP, MKP), ammonium sulphate, calcium nitrate mixtures and micronutrients.',
  caveat:
    'Bill-of-Lading-level data (shipment counts, tonnage per buyer, private buyer emails) is not publicly accessible. Customs databases such as Volza, ImportGenius, Panjiva, Trademo and Egyptian Nafeza records were not accessed for this brief.',
};

export const FERTILIZER_COMPANIES: FertilizerCompany[] = [
  {
    id: 'evergrow',
    name: 'Evergrow for Specialty Fertilizers',
    location: 'Giza / Sadat City',
    category: 'Specialty manufacturer & raw material buyer',
    products: 'SOP (360k t/yr capacity), calcium nitrate (120k t/yr), NPK, water-soluble fertilizers; sources imported potash (MOP/KCl)',
    classification: 'B',
    bucket: 'importer_verified',
    priorityTier: 1,
    evidence: 'Local scale and specialty feedstock dependency documented via Ken Research & Egypt Globe.',
    gap: 'Exact B/L tonnage not publicly verified.',
  },
  {
    id: 'ncic',
    name: 'El Nasr Company for Intermediate Chemicals (NCIC)',
    location: 'Giza / Ain Sokhna',
    category: 'Major manufacturer & industrial chemical buyer',
    products: 'Urea, DAP, TSP, SSP, sulphuric/phosphoric acid, NPK; documented buyer of industrial chemicals & intermediates',
    classification: 'B',
    bucket: 'importer_verified',
    priorityTier: 1,
    evidence: 'Documented producer and industrial chemical buyer (go4WorldBusiness / Egypt Globe).',
    gap: 'Specific 2024–2026 shipment frequency not publicly verified.',
  },
  {
    id: 'rich-group',
    name: 'Rich Group',
    location: 'Egypt',
    category: 'Fertilizer & agrochemical formulator',
    products: 'Fertilizers, soil conditioners, growth regulators, pesticides manufactured using imported raw materials',
    classification: 'B',
    bucket: 'importer_verified',
    priorityTier: 2,
    evidence: 'Explicitly confirms production using imported raw materials (Egypt Yellow Pages).',
    gap: 'Origin/supplier list not publicly verified.',
  },
  {
    id: 'agro-safe',
    name: 'Agro Safe for Chemicals',
    location: 'Tanta (Gharbeya) / Cairo',
    category: 'Importer / agent for international manufacturers',
    products: 'Fertilizers, liquid fertilizers, pesticides, herbicides, seeds',
    classification: 'B',
    bucket: 'importer_verified',
    priorityTier: 2,
    evidence: 'Publicly states role as Egyptian agent for international agricultural input manufacturers.',
    gap: 'Latest shipment date not publicly verified.',
  },
  {
    id: 'site-sea',
    name: 'Site Sea',
    location: 'Egypt',
    category: 'Chemical importer / buyer',
    products: 'Ferrous sulphate monohydrate, magnesium sulphate heptahydrate (feed & tech), zinc sulphate monohydrate, nitric acid, calcium chloride',
    classification: 'A/B',
    bucket: 'importer_verified',
    priorityTier: 3,
    evidence: 'Active Dec 2024 documented chemical procurement inquiry covering 180+ items (go4WorldBusiness).',
    gap: 'B/L confirmation not publicly verified.',
  },
  {
    id: 'el-fath',
    name: 'El Fath for Import & Distribution',
    location: 'Tanta, Gharbeya',
    category: 'Importer & distributor',
    products: 'Agricultural fertilizers & inputs',
    classification: 'C',
    bucket: 'importer_potential',
    evidence: 'Registered as an import & distribution entity.',
    gap: 'Specific HS codes/origins not publicly verified.',
  },
  {
    id: 'international-trading-services',
    name: 'International Trading Services',
    location: 'Egypt',
    category: 'Chemical & micronutrient buyer',
    products: 'Ferrous, copper, zinc and magnesium sulphates, MKP, DCP, MCP, ammonium sulphate',
    classification: 'C',
    bucket: 'importer_potential',
    priorityTier: 3,
    evidence: 'Historical buy-side inquiries for micronutrient salts & MKP.',
    gap: '2025–2026 shipment volume not publicly verified.',
  },
  {
    id: 'tiba-trading',
    name: 'Tiba for Trading, Development & Agencies',
    location: 'Egypt',
    category: 'Trading & chemical buyer',
    products: 'Copper sulphate, ferrous sulphate, magnesium sulphate, zinc sulphate, zinc oxide',
    classification: 'C',
    bucket: 'importer_potential',
    priorityTier: 3,
    evidence: 'Documented chemical trading/buying profile.',
    gap: 'Latest B/L not publicly verified.',
  },
  {
    id: 'makka',
    name: 'Makka',
    location: 'Egypt',
    category: 'Fertilizer buyer / trader',
    products: 'Urea, NP/NPK, DAP, AS, TSP, SOP, MKP, iron/magnesium/zinc/copper sulphates, boric acid, calcium nitrate',
    classification: 'C',
    bucket: 'importer_potential',
    evidence: 'Historical broad-spectrum fertilizer buyer.',
    gap: 'Current volume not publicly verified.',
  },
  {
    id: 'green-magic',
    name: 'Green Magic for Agricultural Development',
    location: 'Sadat City, Menofeya',
    category: 'Manufacturer / import & export',
    products: 'Agricultural fertilizers, specialty nutrients, pesticides',
    classification: 'C',
    bucket: 'importer_potential',
    evidence: 'Operates factory + import/export license.',
    gap: 'Verified import origins not publicly verified.',
  },
  {
    id: 'technovalley',
    name: 'Technovalley for Agricultural Development',
    location: 'Sadat City, Menofeya',
    category: 'Manufacturer / import & export',
    products: 'Fertilizers and agricultural pesticides',
    classification: 'C',
    bucket: 'importer_potential',
    evidence: 'Registered with import/export operations.',
    gap: 'Specific raw material imports not publicly verified.',
  },
  {
    id: 'al-waha',
    name: 'Al-Waha Company for Import, Export Fertilizers',
    location: 'El Noubareya, Beheira',
    category: 'Importer / exporter / distributor',
    products: 'Fertilizers, growth regulators, pesticides',
    classification: 'C',
    bucket: 'importer_potential',
    evidence: 'Strategically located in the Beheira agricultural hub.',
    gap: 'Verified B/L not publicly verified.',
  },
  {
    id: 'sitra-chem',
    name: 'Sitra Chem for Chemical Industries',
    location: 'El Noubareya, Beheira',
    category: 'Manufacturer & distributor',
    products: 'Humic substances, specialty plant nutrients, fertilizers',
    classification: 'C',
    bucket: 'importer_potential',
    priorityTier: 2,
    evidence: 'Blends/manufactures specialty fertilizers likely using imported technical salts/chelates.',
  },
  {
    id: 'keymanda',
    name: 'Keymanda Fertilizer & Chemical Industries',
    location: 'El Beheira',
    category: 'Specialty manufacturer',
    products: 'Liquid, powder, suspended, complex fertilizers, salinity treatments',
    classification: 'C',
    bucket: 'importer_potential',
    priorityTier: 2,
    evidence: 'High-value formulation profile (typical user of imported MKP, MAP, chelates).',
  },
  {
    id: 'dotra',
    name: 'Dotra',
    location: 'Giza',
    category: 'Agro-input company',
    products: 'Crop nutrition targeting export-oriented farms',
    classification: 'C',
    bucket: 'importer_potential',
    evidence: 'Serves export growers who demand high-purity imported fertigation grades.',
  },
  {
    id: 'ferchem-misr',
    name: 'Ferchem Misr Fertilizers and Chemicals',
    location: 'Sadat City',
    category: 'Manufacturer',
    products: 'Specialty & compound fertilizers, chemicals',
    classification: 'D',
    bucket: 'local_supply',
    evidence: 'Established Sadat City player.',
    gap: 'Raw material import share not publicly verified.',
  },
  {
    id: 'abu-qir',
    name: 'Abu Qir Fertilizers (AFC)',
    location: 'Alexandria',
    category: 'Major manufacturer / exporter',
    products: 'Granular & prilled urea (1.23M t/yr combined), AN',
    classification: 'D',
    bucket: 'local_supply',
    evidence: 'Major net exporter.',
    gap: 'Low priority for import freight.',
  },
  {
    id: 'mopco',
    name: 'MOPCO',
    location: 'Damietta',
    category: 'Major manufacturer / exporter',
    products: 'Urea (1.74M t sold FY 2024; 54% exported), ammonia',
    classification: 'D',
    bucket: 'local_supply',
    evidence: 'Major net exporter.',
    gap: 'Low priority for import freight.',
  },
  {
    id: 'efc',
    name: 'Egyptian Fertilizers Company (EFC)',
    location: 'Ain Sokhna',
    category: 'Major manufacturer / exporter',
    products: 'Urea, ammonia (Fertiglobe platform)',
    classification: 'D',
    bucket: 'local_supply',
    evidence: 'Major net exporter.',
    gap: 'Low priority for import freight.',
  },
  {
    id: 'kima',
    name: 'KIMA',
    location: 'Aswan',
    category: 'Major manufacturer / exporter',
    products: 'Urea, nitrogen fertilizers',
    classification: 'D',
    bucket: 'local_supply',
    evidence: 'Major net exporter.',
    gap: 'Low priority for import freight.',
  },
  {
    id: 'efic',
    name: 'EFIC (Financial & Industrial Egyptian Co.)',
    location: 'Cairo / Kafr El-Zayat',
    category: 'Major manufacturer',
    products: 'Sulphuric acid, ammonium sulphate, SSP/NP',
    classification: 'D',
    bucket: 'local_supply',
    evidence: 'Major domestic producer.',
  },
];

/* ----------------------------------------------------------------------------
 * Priority shortlist (Deliverable 4 of the brief)
 * -------------------------------------------------------------------------- */

export interface FertPriorityTier {
  tier: 1 | 2 | 3;
  title: string;
  companies: string[];
  why: string;
}

export const FERTILIZER_PRIORITIES: FertPriorityTier[] = [
  {
    tier: 1,
    title: 'High volume / recurring raw materials',
    companies: ['Evergrow', 'NCIC'],
    why: 'Industrial-scale procurement; best fit for bulk/breakbulk or recurring multi-FCL contracts.',
  },
  {
    tier: 2,
    title: 'High-margin FCL specialty importers',
    companies: ['Rich Group', 'Keymanda', 'Sitra Chem', 'Agro Safe'],
    why: "Constant need for imported China/EU water-soluble technical salts (TMAP, MKP, SOP) packed in 25kg/50kg/jumbo bags in 20' FCLs.",
  },
  {
    tier: 3,
    title: 'Chemical & micronutrient FCL traders',
    companies: ['Site Sea', 'International Trading Services', 'Tiba for Trading', 'Chemobits Co.'],
    why: "Ideal 20' heavy-cargo FCL opportunities from China, India and Turkey. Site Sea had an active late-2024 chemical sourcing inquiry.",
  },
];

/* ----------------------------------------------------------------------------
 * Product → prospect mapping (Deliverable 2)
 * -------------------------------------------------------------------------- */

export interface FertProductMap {
  id: string;
  product: string;
  hs: string;
  targets: string[];
}

export const FERTILIZER_PRODUCTS: FertProductMap[] = [
  {
    id: 'map-mkp',
    product: 'MAP / Technical Grade MAP & MKP',
    hs: 'HS 3105.40 / 2835.24',
    targets: ['Evergrow', 'Keymanda', 'Sitra Chem', 'Rich Group', 'Makka', 'International Trading Services'],
  },
  {
    id: 'sop-mop',
    product: 'Potassium Sulphate (SOP) & MOP',
    hs: 'HS 3104',
    targets: ['Evergrow', 'NCIC', 'Egypt Globe Group'],
  },
  {
    id: 'as-can',
    product: 'Ammonium Sulphate & Calcium Nitrate',
    hs: 'HS 3102.21 / 3102.60',
    targets: ['Dotra', 'Agro Safe', 'Evergrow', 'Al-Waha', 'Nile Trade', 'Daneya Group', 'Bargain-Trade'],
  },
  {
    id: 'micro',
    product: 'Zinc, Iron, Manganese, Magnesium & Copper Sulphates + Boric Acid',
    hs: 'HS 2833 / 2810',
    targets: ['Site Sea', 'International Trading Services', 'Tiba for Trading', 'Makka', 'Chemobits Co. (Borg El Arab)', 'Zinc Misr'],
  },
  {
    id: 'npk',
    product: 'NPK & Specialty Blends',
    hs: 'HS 3105.20',
    targets: ['Rich Group', 'Green Magic', 'Technovalley', 'Agro Safe', 'El Fath'],
  },
];

/* ----------------------------------------------------------------------------
 * Country-of-origin matrix (Deliverable 3)
 * -------------------------------------------------------------------------- */

export interface FertOriginRow {
  country: string;
  valueUsdM: number;
  /** Year-over-year change in USD million, only where the brief gives it. */
  yoyUsdM?: number;
}

export interface FertOriginBlock {
  id: string;
  title: string;
  period: string;
  totalUsdM: number;
  rows: FertOriginRow[];
  composition?: string;
  note: string;
}

export const FERTILIZER_ORIGINS: FertOriginBlock[] = [
  {
    id: 'hs31-2025',
    title: 'All fertilizer imports (HS 31)',
    period: '2025',
    totalUsdM: 369.04,
    rows: [
      { country: 'Jordan', valueUsdM: 105.65 },
      { country: 'China', valueUsdM: 37.08 },
      { country: 'Belgium', valueUsdM: 28.69 },
      { country: 'Norway', valueUsdM: 23.8 },
      { country: 'Spain', valueUsdM: 21.73 },
    ],
    note: 'Top partners from the WITS baseline in the brief; the remaining value comes from other partners. Jordan is dominated by potash / MOP.',
  },
  {
    id: 'hs3102-2024',
    title: 'Nitrogenous fertilizers (HS 3102)',
    period: '2024',
    totalUsdM: 45.3,
    rows: [
      { country: 'Russia', valueUsdM: 14.3, yoyUsdM: 2.64 },
      { country: 'Norway', valueUsdM: 12.8 },
      { country: 'Turkey', valueUsdM: 6.8, yoyUsdM: 6.72 },
      { country: 'China', valueUsdM: 5.86, yoyUsdM: 3.03 },
      { country: 'Italy', valueUsdM: 1.6 },
    ],
    composition: '~87% HS 3102.60 (double salts / mixtures of calcium nitrate & ammonium nitrate) · ~10% HS 3102.21 (ammonium sulphate)',
    note: 'Turkey was the fastest growing origin (+USD 6.72M YoY), followed by China (+USD 3.03M).',
  },
];

/* ----------------------------------------------------------------------------
 * Ports & cargo profile (Deliverable 5)
 * -------------------------------------------------------------------------- */

export interface FertPort {
  id: string;
  name: string;
  codes: string;
  role: string;
  cargo: string;
  hinterland: string;
}

export const FERTILIZER_PORTS: FertPort[] = [
  {
    id: 'alexandria',
    name: 'Alexandria / Dekheila',
    codes: 'EGALY',
    role: 'Dominant FCL gateway',
    cargo: 'Containerized specialty fertilizers, micronutrients and chemicals from China, Turkey and Europe.',
    hinterland: 'Sadat City · El Noubareya (Beheira) · Tanta · Borg El Arab',
  },
  {
    id: 'sokhna',
    name: 'Ain Sokhna / Adabiya',
    codes: 'EGSOK · EGADA',
    role: 'Red Sea & potash gateway',
    cargo: 'Jordanian potash (MOP), Red Sea bulk vessels, China/India direct FCL calls.',
    hinterland: 'Ain Sokhna (NCIC) · Greater Cairo · 10th of Ramadan',
  },
  {
    id: 'damietta',
    name: 'Damietta',
    codes: 'EGDAM',
    role: 'Bulk export terminal (MOPCO)',
    cargo: 'Primary bulk export terminal; secondary for bulk raw material discharges.',
    hinterland: 'Damietta',
  },
];

export interface FertCargoProfile {
  id: string;
  title: string;
  detail: string;
}

export const FERTILIZER_CARGO: FertCargoProfile[] = [
  {
    id: 'fcl',
    title: "20' GP heavy FCL (24–27 MT payload)",
    detail:
      "Standard for technical MAP, MKP, zinc/magnesium/ferrous sulphates and boric acid in 25kg/50kg PP bags or 1 MT jumbo bags from China (Qingdao/Tianjin/Shanghai), India and Turkey.",
  },
  {
    id: 'bulk',
    title: 'Bulk / breakbulk vessels',
    detail: 'Standard for Jordanian MOP (Aqaba → Sokhna/Adabiya) and Russian/Turkish ammonium sulphate.',
  },
];

/* ----------------------------------------------------------------------------
 * China → Egypt freight indications (supplied Dec 2026)
 * -------------------------------------------------------------------------- */

export const FERTILIZER_FREIGHT_AS_OF = '21–22 December 2026';

export const FERTILIZER_FREIGHT_BASIS: string[] = [
  "20' GP Heavy FCL, target payload 24–27 t - subject to carrier approval, container maximum weight and road transport limits.",
  'Port-to-port ocean freight in USD.',
  'Excludes origin and destination charges, clearance, inland transport and any additional fees.',
];

export interface FertFreightLane {
  id: string;
  originPort: string;
  toAlexandria: string;
  toSokhna: string;
  caveat?: string;
}

/** Market indications - NOT confirmed booking offers. */
export const FERTILIZER_FREIGHT_LANES: FertFreightLane[] = [
  { id: 'qingdao', originPort: 'Qingdao', toAlexandria: 'USD 5,300–5,900', toSokhna: '≈ USD 4,900' },
  {
    id: 'tianjin',
    originPort: 'Tianjin',
    toAlexandria: '≈ USD 5,000',
    toSokhna: '≈ USD 5,500 *',
    caveat: '* Very limited sample - treat the Tianjin → Sokhna figure as unreliable, not as an average.',
  },
  { id: 'shanghai', originPort: 'Shanghai', toAlexandria: 'USD 5,650–6,100', toSokhna: '≈ USD 4,800' },
  { id: 'ningbo', originPort: 'Ningbo', toAlexandria: 'USD 5,600–6,300', toSokhna: '≈ USD 4,800' },
];

export const FERTILIZER_FREIGHT_READING: string[] = [
  'Available Alexandria / Dekheila indications average roughly USD 5,700–5,900 per container.',
  'Sokhna averages around USD 4,900–5,000, but some port data is less reliable.',
  'Sokhna is not always cheaper: compare quotes for the same sailing date, booking terms and charges.',
];

export const FERTILIZER_FREIGHT_NOTE =
  'Market indications, not confirmed booking offers. Treat them as a negotiation range, not a fixed price. Alexandria figures are based on published lane data; Sokhna figures come from a quote intermediary covering the last 28 days.';

export interface FertCarrierOption {
  id: string;
  rank: number;
  carrier: string;
  focus: string;
  service?: string;
  evidence: string;
}

/** Practical shortlist ordered by documented service on the lane, not brand fame. */
export const FERTILIZER_CARRIER_OPTIONS: FertCarrierOption[] = [
  {
    id: 'cma-cgm',
    rank: 1,
    carrier: 'CMA CGM',
    focus: 'High priority · Sokhna',
    service: 'REX2 (Red Sea Express 2)',
    evidence: 'REX2 links Qingdao, Ningbo and Shanghai with Ain Sokhna.',
  },
  {
    id: 'evergreen',
    rank: 2,
    carrier: 'Evergreen',
    focus: 'High priority · Sokhna',
    service: 'OGRD',
    evidence: 'OGRD links Chinese ports with Sokhna, with actual sailing data on the lane.',
  },
  {
    id: 'one',
    rank: 3,
    carrier: 'ONE',
    focus: 'Sokhna',
    service: 'RCS',
    evidence: 'RCS is linked to Evergreen and ONE operations into Sokhna, with operational data on the lane.',
  },
  {
    id: 'cosco',
    rank: 4,
    carrier: 'COSCO',
    focus: 'Sokhna & Alexandria',
    evidence: 'Sailing data to Sokhna and published rates to Alexandria - worth requesting both.',
  },
  {
    id: 'yang-ming',
    rank: 5,
    carrier: 'Yang Ming',
    focus: 'Alexandria / Dekheila',
    evidence: 'Comparison option to Alexandria / Dekheila with published rates from Shanghai.',
  },
  {
    id: 'hmm',
    rank: 6,
    carrier: 'HMM',
    focus: 'Alexandria',
    evidence: 'Additional Alexandria option with sailing data from Ningbo.',
  },
];

export const FERTILIZER_CARRIER_WARNING =
  'X-Press Feeders runs CEX covering Qingdao, Shanghai, Ningbo, Sokhna and Alexandria - but it is not an automatic substitute for contracting with the ocean carrier: establish who the operating carrier and the booking party are.';

export interface FertAmPriority {
  priority: 1 | 2 | 3;
  carriers: string[];
  use: string;
}

export const FERTILIZER_AM_PRIORITIES: FertAmPriority[] = [
  { priority: 1, carriers: ['CMA CGM', 'Evergreen', 'ONE'], use: 'Ain Sokhna' },
  { priority: 2, carriers: ['COSCO', 'Yang Ming', 'HMM'], use: 'Alexandria & Dekheila' },
  { priority: 3, carriers: ['MSC', 'EMC', 'ZIM', 'Wan Hai'], use: 'Comparison quotes and route confirmation' },
];

/* ----------------------------------------------------------------------------
 * Research 2 — documented China → Egypt routings & quote conditions (Dec 2026)
 * -------------------------------------------------------------------------- */

export interface FertRouteNote {
  id: string;
  carrier: string;
  lane: string;
  detail: string;
}

export const FERTILIZER_ROUTE_NOTES: FertRouteNote[] = [
  {
    id: 'maersk-alex',
    carrier: 'Maersk',
    lane: 'China → Alexandria / Dekheila',
    detail: 'Regular Shanghai → Alexandria sailings.',
  },
  {
    id: 'maersk-sokhna',
    carrier: 'Maersk',
    lane: 'China → Ain Sokhna',
    detail: 'Direct services from Ningbo, Qingdao, Nansha and Shenzhen to Sokhna.',
  },
  {
    id: 'one-alex',
    carrier: 'ONE',
    lane: 'Shanghai → Alexandria',
    detail: 'Serves the lane (transit depends on direct vs transshipment sailing).',
  },
  {
    id: 'one-damietta',
    carrier: 'ONE',
    lane: 'Qingdao → Damietta',
    detail: 'Direct sailings 26–33 days, or 29–45 days with transshipment depending on the sailing.',
  },
];

export const FERTILIZER_TRANSIT_NOTE =
  'Expected transit overall is 24–49 days: direct calls are fastest (Sokhna), transshipment adds time (Mediterranean ports such as Alexandria and Damietta).';

export interface FertQuoteCheck {
  id: string;
  title: string;
  detail: string;
}

export const FERTILIZER_QUOTE_CHECKS: FertQuoteCheck[] = [
  {
    id: 'dthc',
    title: 'Separate DTHC & local charges',
    detail:
      'Spot prices on platforms often exclude Egyptian port charges, clearance and 14% VAT. Ask for destination charges separately.',
  },
  {
    id: 'free-time',
    title: 'Request 14 or 21 days free time',
    detail:
      'Especially for heavy cargo and chemical/fertilizer customs clearance - demurrage and delays can eat the margin in two days.',
  },
  {
    id: 'acid',
    title: 'Monitor the ACID',
    detail:
      'The customer must issue the 19-digit ACID from the Nafeza platform and the Chinese supplier must upload the documents.',
  },
];

/* ----------------------------------------------------------------------------
 * Attached workbook: China_Egypt_Freight_Rates.xlsx
 * Public Chinese agent quotes for Egypt, April–May 2024. HISTORICAL ONLY.
 * -------------------------------------------------------------------------- */

export const FERTILIZER_BENCH_AS_OF = 'April–May 2024';
export const FERTILIZER_BENCH_SOURCE_FILE = 'China_Egypt_Freight_Rates.xlsx';
export const FERTILIZER_BENCH_SOURCE_URL = 'https://www.yunfei89.com/country62/';

export interface FertBenchQuote {
  id: number;
  pol: string;
  pod: string;
  gp20: number;
  gp40: number;
  hq40: number;
  carrier: string;
  direct: boolean;
  transitDays: number;
  valid: string;
}

export const FERTILIZER_BENCH_QUOTES: FertBenchQuote[] = [
  { id: 1, pol: 'GUANGZHOU', pod: 'Ain Sokhna (EGSOK)', gp20: 3720, gp40: 4700, hq40: 4700, carrier: 'ESL', direct: false, transitDays: 22, valid: '2024-05-04' },
  { id: 2, pol: 'QINGDAO', pod: 'Port Said (EGPSD)', gp20: 4370, gp40: 5270, hq40: 5270, carrier: 'HPL', direct: true, transitDays: 40, valid: '2024-05-02' },
  { id: 3, pol: 'QINGDAO', pod: 'Ain Sokhna (EGSOK)', gp20: 3610, gp40: 4590, hq40: 4590, carrier: 'CUL', direct: true, transitDays: 23, valid: '2024-04-19' },
  { id: 4, pol: 'QINGDAO', pod: 'Ain Sokhna (EGSOK)', gp20: 3970, gp40: 5120, hq40: 5120, carrier: 'SLG', direct: true, transitDays: 29, valid: '2024-05-05' },
  { id: 5, pol: 'TIANJIN', pod: 'Ain Sokhna (EGSOK)', gp20: 3425, gp40: 4040, hq40: 4040, carrier: 'ESL', direct: false, transitDays: 43, valid: '2024-05-02' },
  { id: 6, pol: 'TIANJIN', pod: 'Ain Sokhna (EGSOK)', gp20: 4400, gp40: 5890, hq40: 5890, carrier: 'SLG', direct: false, transitDays: 32, valid: '2024-04-21' },
  { id: 7, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3355, gp40: 3780, hq40: 3780, carrier: 'MSK', direct: false, transitDays: 63, valid: '2024-05-07' },
  { id: 8, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3375, gp40: 3810, hq40: 3810, carrier: 'MSK', direct: false, transitDays: 63, valid: '2024-04-25' },
  { id: 9, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3375, gp40: 3830, hq40: 3830, carrier: 'MSK', direct: false, transitDays: 44, valid: '2024-04-28' },
  { id: 10, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3400, gp40: 4410, hq40: 4410, carrier: 'YML', direct: false, transitDays: 30, valid: '2024-05-05' },
  { id: 11, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3425, gp40: 4450, hq40: 4450, carrier: 'YML', direct: false, transitDays: 34, valid: '2024-04-20' },
  { id: 12, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3554, gp40: 4538, hq40: 4538, carrier: 'EMC', direct: true, transitDays: 35, valid: '2024-04-27' },
  { id: 13, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3564, gp40: 4558, hq40: 4558, carrier: 'EMC', direct: true, transitDays: 35, valid: '2024-04-30' },
  { id: 14, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3545, gp40: 4630, hq40: 4630, carrier: 'YML', direct: true, transitDays: 30, valid: '2024-04-22' },
  { id: 15, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3630, gp40: 4640, hq40: 4640, carrier: 'MSC', direct: false, transitDays: 32, valid: '2024-04-22' },
  { id: 16, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3749, gp40: 4664, hq40: 4664, carrier: 'CMA', direct: true, transitDays: 29, valid: '2024-05-07' },
  { id: 17, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3665, gp40: 4680, hq40: 4680, carrier: 'COSCO', direct: false, transitDays: 56, valid: '2024-04-27' },
  { id: 18, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3554, gp40: 4788, hq40: 4788, carrier: 'EMC', direct: false, transitDays: 33, valid: '2024-04-25' },
  { id: 19, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3670, gp40: 4820, hq40: 4820, carrier: 'OOCL', direct: true, transitDays: 25, valid: '2024-04-22' },
  { id: 20, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3905, gp40: 4910, hq40: 4910, carrier: 'COSCO', direct: true, transitDays: 50, valid: '2024-04-23' },
  { id: 21, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 3770, gp40: 5020, hq40: 5020, carrier: 'COSCO', direct: false, transitDays: 37, valid: '2024-05-06' },
  { id: 22, pol: 'SHANGHAI', pod: 'Alexandria (EGALY)', gp20: 4287, gp40: 5722, hq40: 5722, carrier: 'OOCL', direct: true, transitDays: 31, valid: '2024-04-19' },
  { id: 23, pol: 'SHANGHAI', pod: 'Damietta (EGDAM)', gp20: 2856, gp40: 3922, hq40: 3922, carrier: 'HMM', direct: true, transitDays: 29, valid: '2024-05-07' },
  { id: 24, pol: 'SHANGHAI', pod: 'Damietta (EGDAM)', gp20: 3370, gp40: 4320, hq40: 4320, carrier: 'YML', direct: true, transitDays: 25, valid: '2024-04-21' },
  { id: 25, pol: 'SHANGHAI', pod: 'Damietta (EGDAM)', gp20: 3047, gp40: 4454, hq40: 4454, carrier: 'ONE', direct: true, transitDays: 25, valid: '2024-04-30' },
  { id: 26, pol: 'SHANGHAI', pod: 'Damietta (EGDAM)', gp20: 3450, gp40: 4520, hq40: 4520, carrier: 'YML', direct: true, transitDays: 24, valid: '2024-05-07' },
  { id: 27, pol: 'SHANGHAI', pod: 'Damietta (EGDAM)', gp20: 3730, gp40: 4860, hq40: 4860, carrier: 'MSC', direct: false, transitDays: 27, valid: '2024-04-24' },
  { id: 28, pol: 'SHANGHAI', pod: 'Damietta (EGDAM)', gp20: 4004, gp40: 5497, hq40: 5497, carrier: 'HMM', direct: true, transitDays: 25, valid: '2024-04-22' },
  { id: 29, pol: 'SHANGHAI', pod: 'Port Said (EGPSD)', gp20: 3630, gp40: 4650, hq40: 4650, carrier: 'MSC', direct: false, transitDays: 31, valid: '2024-05-01' },
  { id: 30, pol: 'SHANGHAI', pod: 'Port Said (EGPSD)', gp20: 4154, gp40: 4728, hq40: 4728, carrier: 'EMC', direct: true, transitDays: 35, valid: '2024-04-23' },
  { id: 31, pol: 'SHANGHAI', pod: 'Port Said (EGPSD)', gp20: 3714, gp40: 4838, hq40: 4838, carrier: 'EMC', direct: true, transitDays: 35, valid: '2024-05-03' },
  { id: 32, pol: 'SHANGHAI', pod: 'Port Said (EGPSD)', gp20: 3764, gp40: 4958, hq40: 4958, carrier: 'EMC', direct: true, transitDays: 35, valid: '2024-05-02' },
  { id: 33, pol: 'SHANGHAI', pod: 'Port Said (EGPSD)', gp20: 4010, gp40: 5400, hq40: 5400, carrier: 'COSCO', direct: false, transitDays: 26, valid: '2024-04-28' },
  { id: 34, pol: 'SHANGHAI', pod: 'Ain Sokhna (EGSOK)', gp20: 3410, gp40: 4390, hq40: 4390, carrier: 'ESL', direct: false, transitDays: 21, valid: '2024-04-22' },
  { id: 35, pol: 'SHANGHAI', pod: 'Ain Sokhna (EGSOK)', gp20: 4120, gp40: 5090, hq40: 5090, carrier: 'CUL', direct: true, transitDays: 31, valid: '2024-05-06' },
  { id: 36, pol: 'SHANGHAI', pod: 'Ain Sokhna (EGSOK)', gp20: 4100, gp40: 5100, hq40: 5100, carrier: 'CUL', direct: true, transitDays: 21, valid: '2024-04-18' },
  { id: 37, pol: 'SHANGHAI', pod: 'Ain Sokhna (EGSOK)', gp20: 4120, gp40: 5100, hq40: 5100, carrier: 'CUL', direct: true, transitDays: 28, valid: '2024-04-30' },
  { id: 38, pol: 'SHANGHAI', pod: 'Ain Sokhna (EGSOK)', gp20: 4520, gp40: 5390, hq40: 5390, carrier: 'WANHAI', direct: true, transitDays: 25, valid: '2024-04-30' },
  { id: 39, pol: 'NINGBO', pod: 'Alexandria (EGALY)', gp20: 3425, gp40: 4140, hq40: 4140, carrier: 'MSK', direct: false, transitDays: 49, valid: '2024-04-30' },
  { id: 40, pol: 'NINGBO', pod: 'Alexandria (EGALY)', gp20: 3490, gp40: 4450, hq40: 4450, carrier: 'COSCO', direct: false, transitDays: 30, valid: '2024-04-24' },
  { id: 41, pol: 'NINGBO', pod: 'Alexandria (EGALY)', gp20: 3480, gp40: 4480, hq40: 4480, carrier: 'COSCO', direct: false, transitDays: 30, valid: '2024-05-07' },
  { id: 42, pol: 'NINGBO', pod: 'Alexandria (EGALY)', gp20: 3215, gp40: 4730, hq40: 4730, carrier: 'ONE', direct: false, transitDays: 62, valid: '2024-05-02' },
  { id: 43, pol: 'NINGBO', pod: 'Alexandria (EGALY)', gp20: 3685, gp40: 4750, hq40: 4750, carrier: 'MSC', direct: false, transitDays: 27, valid: '2024-04-24' },
  { id: 44, pol: 'NINGBO', pod: 'Alexandria (EGALY)', gp20: 3925, gp40: 4950, hq40: 4950, carrier: 'COSCO', direct: true, transitDays: 48, valid: '2024-05-04' },
  { id: 45, pol: 'NINGBO', pod: 'Alexandria (EGALY)', gp20: 4359, gp40: 4988, hq40: 4988, carrier: 'EMC', direct: true, transitDays: 25, valid: '2024-04-20' },
  { id: 46, pol: 'NINGBO', pod: 'Damietta (EGDAM)', gp20: 3050, gp40: 4220, hq40: 4220, carrier: 'HMM', direct: true, transitDays: 27, valid: '2024-04-22' },
  { id: 47, pol: 'NINGBO', pod: 'Damietta (EGDAM)', gp20: 3675, gp40: 4770, hq40: 4770, carrier: 'MSC', direct: false, transitDays: 33, valid: '2024-04-22' },
  { id: 48, pol: 'NINGBO', pod: 'Damietta (EGDAM)', gp20: 3785, gp40: 5020, hq40: 5020, carrier: 'COSCO', direct: false, transitDays: 26, valid: '2024-04-18' },
  { id: 49, pol: 'NINGBO', pod: 'Damietta (EGDAM)', gp20: 3810, gp40: 5070, hq40: 5070, carrier: 'COSCO', direct: false, transitDays: 26, valid: '2024-04-25' },
  { id: 50, pol: 'NINGBO', pod: 'Ain Sokhna (EGSOK)', gp20: 4075, gp40: 4410, hq40: 4410, carrier: 'WHL', direct: false, transitDays: 32, valid: '2024-04-28' },
];

export const FERTILIZER_BENCH_GENERAL_REFS = [
  { label: '40ft general documented reference (May 2024)', value: 'USD 2,800–3,200 from China main ports to Alexandria / Sokhna' },
  { label: 'DDP 20GP (door-to-door incl. customs, tax, delivery)', value: 'USD 2,200–3,200' },
  { label: 'DDP 40HQ (door-to-door incl. customs, tax, delivery)', value: 'USD 3,500–5,000' },
];

export const FERTILIZER_BENCH_WARNINGS: string[] = [
  'Prices are dated 2024. 2025–2026 rates are highly volatile (Red Sea crisis, surcharges) - an official carrier or agent quote is required.',
  'Ocean freight only - excludes THC, documents, insurance, port fees, customs and inland transport.',
  'Alexandria and Dekheila are treated as one port complex in most quotes; separate Dekheila quotes need a direct inquiry.',
  'Figures come from published agent quotes, not actual Bills of Lading per company.',
  'The Chinese source page is a public page by a freight agent; its text was extracted directly from the page.',
];

/** Analysis notes for the three freight sources (shown in the panel). */
export const FERTILIZER_FREIGHT_ANALYSIS: string[] = [
  'Different time bases: Research 1 is Dec 2026 market indications, the attached workbook is April–May 2024 agent quotes. The 2024 20GP averages (~USD 3,600–4,100) sit far below the Dec 2026 indications (USD 4,800–6,300) - never average or rank them together.',
  'The workbook has no Qingdao→Alexandria or Tianjin→Alexandria quotes; Research 1 covers Tianjin→Alexandria (~USD 5,000) but not Qingdao→Alexandria.',
  'Tianjin→Sokhna is weak in both: Research 1 calls its figure unreliable, and the 2024 workbook shows the widest 40HQ spread (USD 4,040–5,890).',
  'Research 2 adds Maersk routings that Research 1 did not list; ONE appears in all three sources.',
  'Transit: Research 2 gives 24–49 days overall; the 2024 workbook contains a 63-day MSK transshipment row outside that band - treat the band as typical, not a guarantee.',
  'All sources agree that rates exclude local charges; Research 2 adds 14% VAT, free time and ACID as quote conditions.',
];

/* ----------------------------------------------------------------------------
 * Derived benchmark views
 * -------------------------------------------------------------------------- */

export interface FertBenchRoute {
  pol: string;
  pod: string;
  count: number;
  avg20: number;
  avg40: number;
  avg40hq: number;
  min40hq: number;
  max40hq: number;
  carriers: string[];
}

export function benchmarkRoutes(list: FertBenchQuote[] = FERTILIZER_BENCH_QUOTES): FertBenchRoute[] {
  const map = new Map<string, FertBenchQuote[]>();
  for (const q of list) {
    const key = `${q.pol}|${q.pod}`;
    const rows = map.get(key) ?? [];
    rows.push(q);
    map.set(key, rows);
  }
  const avg = (nums: number[]) => Math.round(nums.reduce((s, n) => s + n, 0) / nums.length);
  return [...map.values()]
    .map((rows) => ({
      pol: rows[0].pol,
      pod: rows[0].pod,
      count: rows.length,
      avg20: avg(rows.map((r) => r.gp20)),
      avg40: avg(rows.map((r) => r.gp40)),
      avg40hq: avg(rows.map((r) => r.hq40)),
      min40hq: Math.min(...rows.map((r) => r.hq40)),
      max40hq: Math.max(...rows.map((r) => r.hq40)),
      carriers: [...new Set(rows.map((r) => r.carrier))],
    }))
    .sort((a, b) => a.pol.localeCompare(b.pol) || a.pod.localeCompare(b.pod));
}

export interface FertBenchLine {
  carrier: string;
  ports: string[];
  count: number;
  avg40hq: number;
  min40hq: number;
  directMode: 'all-transshipment' | 'some-direct' | 'all-direct';
}

export function benchmarkLines(list: FertBenchQuote[] = FERTILIZER_BENCH_QUOTES): FertBenchLine[] {
  const map = new Map<string, FertBenchQuote[]>();
  for (const q of list) {
    const rows = map.get(q.carrier) ?? [];
    rows.push(q);
    map.set(q.carrier, rows);
  }
  return [...map.entries()]
    .map(([carrier, rows]) => {
      const directCount = rows.filter((r) => r.direct).length;
      return {
        carrier,
        ports: [...new Set(rows.map((r) => r.pod))],
        count: rows.length,
        avg40hq: Math.round(rows.reduce((s, r) => s + r.hq40, 0) / rows.length),
        min40hq: Math.min(...rows.map((r) => r.hq40)),
        directMode: directCount === 0 ? 'all-transshipment' : directCount === rows.length ? 'all-direct' : 'some-direct',
      } as FertBenchLine;
    })
    .sort((a, b) => b.count - a.count || a.carrier.localeCompare(b.carrier));
}

/* ----------------------------------------------------------------------------
 * Source register (Deliverable 6)
 * -------------------------------------------------------------------------- */

export interface FertSource {
  id: string;
  label: string;
  url: string;
}

export const FERTILIZER_SOURCES: FertSource[] = [
  { id: 'tradingeconomics', label: 'UN Comtrade / Trading Economics — Egypt fertilizer imports (updated Dec 2026)', url: 'https://tradingeconomics.com/egypt/imports/fertilizers' },
  { id: 'oec', label: 'OEC bilateral trade — HS 3102, 2024 data', url: 'https://oec.world/en/profile/bilateral-product/nitrogenous-fertilizers/reporter/egy' },
  { id: 'wits', label: 'World Bank WITS — HS 31 partner-country breakdown', url: 'https://wits.worldbank.org/trade/comtrade/en/country/EGY/year/2023/tradeflow/Imports/partner/ALL/product/31' },
  { id: 'trendeconomy', label: 'TrendEconomy — Egypt HS 3102 sub-heading structure', url: 'https://trendeconomy.com/data/h2/Egypt/3102' },
  { id: 'kenresearch', label: 'Ken Research — Egypt fertilizers market 2025–2026', url: 'https://www.kenresearch.com/egypt-fertilizer-agrochemicals-market' },
  { id: 'egyptglobe', label: 'Egypt Globe Group — 2026 market & port intelligence', url: 'https://egyptglobe.com/markets/egypt-npk-fertilizer' },
  { id: 'yellowpages', label: 'Egypt Yellow Pages — fertilizers directory', url: 'https://yellowpages.com.eg/en/category/fertilizers' },
  { id: 'egypt-business', label: 'Egypt Business Directory — chemicals / fertilizers', url: 'https://www.egypt-business.com/company/katalog/industry/chemicals/fertilizers' },
  { id: 'go4worldbusiness', label: 'go4WorldBusiness — Egyptian buy leads (sulphates & chemicals)', url: 'https://www.go4worldbusiness.com/buyers/egypt/zinc-sulphate.html' },
];

/* ----------------------------------------------------------------------------
 * MOA importer database (2024–2026) merged with the AM brief
 * -------------------------------------------------------------------------- */

export function bucketForClass(c: FertClass): FertBucket {
  if (c === 'D') return 'local_supply';
  if (c === 'C') return 'importer_potential';
  return 'importer_verified';
}

function normalizeCompanyName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Importer rows that are the same entity as a curated AM-brief entry. */
const IMPORTER_MERGE_RULES: { prefix: string; companyId: string }[] = [
  { prefix: 'evergrow for specialty fertilizers', companyId: 'evergrow' },
  { prefix: 'abu qir fertilizers', companyId: 'abu-qir' },
  { prefix: 'misr fertilizer production', companyId: 'mopco' },
  { prefix: 'egyptian chemical industries', companyId: 'kima' },
];

function strongestClass(a: FertClass, b: FertClass): FertClass {
  return FERT_CLASS_ORDER.indexOf(a) <= FERT_CLASS_ORDER.indexOf(b) ? a : b;
}

function importerToCompany(i: FertilizerImporter): FertilizerCompany {
  return {
    id: i.id,
    name: i.name,
    nameAr: i.nameAr,
    location: i.location ?? 'Not stated',
    category: i.category ?? 'Importer / trader',
    products: [i.products, i.grade ? `· ${i.grade}` : undefined].filter(Boolean).join(' '),
    classification: i.importerClass,
    bucket: bucketForClass(i.importerClass),
    evidence: [i.evidenceType, i.evidenceDate].filter(Boolean).join(' · ') || 'MOA registration record',
    gap: i.notes,
    website: i.website,
    email: i.email,
    phone: i.phone,
    linkedin: i.linkedin,
    origin: i.origin,
    supplier: i.supplier,
    port: i.port,
    evidenceDate: i.evidenceDate,
    evidenceType: i.evidenceType,
    notes: i.notes,
    dataset: 'moa_db',
  };
}

function mergeImporterInto(target: FertilizerCompany, i: FertilizerImporter): void {
  target.classification = strongestClass(target.classification, i.importerClass);
  target.bucket = bucketForClass(target.classification);
  target.nameAr ??= i.nameAr;
  target.website ??= i.website;
  target.email ??= i.email;
  target.phone ??= i.phone;
  target.linkedin ??= i.linkedin;
  target.origin ??= i.origin;
  target.supplier ??= i.supplier;
  target.port ??= i.port;
  target.evidenceDate ??= i.evidenceDate;
  target.evidenceType ??= i.evidenceType;
  target.notes = [target.notes, i.notes].filter(Boolean).join(' ');
  target.dataset = 'both';
}

/**
 * One deduplicated directory: the AM-brief companies plus the MOA importer
 * database rows, with overlapping entities merged exactly once.
 */
export const ALL_FERTILIZER_COMPANIES: FertilizerCompany[] = (() => {
  const out: FertilizerCompany[] = FERTILIZER_COMPANIES.map((c) => ({ ...c, dataset: 'am_brief' as const }));
  const byId = new Map(out.map((c) => [c.id, c]));
  for (const imp of FERTILIZER_IMPORTERS) {
    const norm = normalizeCompanyName(imp.name);
    const rule = IMPORTER_MERGE_RULES.find((r) => norm.startsWith(r.prefix));
    const target = rule ? byId.get(rule.companyId) : undefined;
    if (target) {
      mergeImporterInto(target, imp);
      continue;
    }
    out.push(importerToCompany(imp));
  }
  return out;
})();

/** Counts behind the deduplicated directory (shown in the panel). */
export const FERTILIZER_DB_MERGE = {
  importerRows: FERTILIZER_IMPORTERS.length,
  briefCompanies: FERTILIZER_COMPANIES.length,
  mergedDuplicates: FERTILIZER_COMPANIES.length + FERTILIZER_IMPORTERS.length - ALL_FERTILIZER_COMPANIES.length,
  total: ALL_FERTILIZER_COMPANIES.length,
};

/* ----------------------------------------------------------------------------
 * Derived helpers
 * -------------------------------------------------------------------------- */

export function fertilizerCompaniesByBucket(list: FertilizerCompany[] = ALL_FERTILIZER_COMPANIES) {
  return FERT_BUCKETS.map((bucket) => ({
    bucket,
    companies: list
      .filter((c) => c.bucket === bucket.id)
      .sort(
        (a, b) =>
          (a.priorityTier ?? 9) - (b.priorityTier ?? 9) ||
          FERT_CLASS_ORDER.indexOf(a.classification) - FERT_CLASS_ORDER.indexOf(b.classification) ||
          a.name.localeCompare(b.name)
      ),
  })).filter((g) => g.companies.length > 0);
}

export function importFocusedCount(list: FertilizerCompany[] = ALL_FERTILIZER_COMPANIES): number {
  return list.filter((c) => c.bucket !== 'local_supply').length;
}
