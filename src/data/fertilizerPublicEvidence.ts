/**
 * Research 2 - "Egyptian fertilizer importers and buyers: public-evidence
 * baseline". Evidence cutoff: 22 December 2026.
 *
 * Transcribed from the supplied research document. This research establishes
 * a market and prospect map, NOT a comprehensive list of named Egyptian
 * importers: country-level trade data identifies products and values, not
 * consignee companies.
 *
 * HONESTY RULES (kept from the source):
 * - NPV means "not publicly verified in the evidence reviewed" - it never
 *   means zero.
 * - C/D entries are prospects and market-map companies, not verified buyers.
 * - National import totals are not company shipment volumes.
 * - Paid consignee-level datasets (ImportGenius, Panjiva, Trademo, Volza) and
 *   Egyptian customs importer microdata were NOT accessed.
 */

export const PUBLIC_EVIDENCE_AS_OF = '22 December 2026';

export const PUBLIC_EVIDENCE_TITLE = 'Egyptian fertilizer importers and buyers: public-evidence baseline';

export const PUBLIC_EVIDENCE_HEADLINE =
  'This research establishes a useful market and prospect map, but it does not establish a comprehensive list of named Egyptian importers.';

export const PUBLIC_EVIDENCE_NPV_NOTE =
  'NPV means "not publicly verified in the evidence reviewed" - it does not mean zero. For named C/D prospects, the latest import date, product-origin link, supplier, shipment frequency, quantity, packaging, port, FCL/bulk mode, public email, phone and LinkedIn are NPV unless explicitly stated otherwise.';

export const PUBLIC_EVIDENCE_FINDINGS: string[] = [
  'Country-level trade data retrieved identifies products and values, not consignee companies.',
  "Volza reports 217 fertilizer import shipments, 35 buyers and 55 suppliers, and names the United States, Turkey and Russia among Egypt's leading sources; however, the publicly visible examples do not identify the Egyptian buyers. Volza's detailed shipment access is paid.",
  'Class A - no named company could be verified from the accessible evidence reviewed.',
  'Class B - one company qualifies for publicly described international trading/sourcing, but the evidence is export-oriented and does not establish Egyptian fertilizer imports.',
  'Class C - several fertilizer distributors, traders and industrial projects are credible prospects, but their imports are not verified.',
  'Class D - several local producers and distributors are included for market mapping. Their local production is not evidence of imports.',
  'Most important documented 2024 import lanes: MOP at about 285,426 tonnes / US$104.2m; broader HS 3105 fertilizers; and sulphur as an industrial raw material. These are national trade flows, not company shipment volumes.',
  'A public MAP 12-61-0 buyer inquiry specifies one 20-foot container to Dekheila, but it does not identify a legal company or prove that a shipment occurred.',
];

export type PublicEvidenceClass = 'A' | 'B' | 'C' | 'D';

export const PUBLIC_EVIDENCE_CLASS_KEY: {
  code: PublicEvidenceClass;
  label: string;
  description: string;
}[] = [
  {
    code: 'A',
    label: 'Confirmed direct importer',
    description:
      'Documented import shipments, customs bills of lading, or direct regulatory import filings linking company + product + foreign origin.',
  },
  {
    code: 'B',
    label: 'Verified international sourcing',
    description:
      'Publicly confirmed imported agency brands, foreign distributorship agreements, or verified international trading catalogues; individual bill of lading masked or aggregated.',
  },
  {
    code: 'C',
    label: 'Potential importer / industrial buyer',
    description:
      'Formulator, industrial chemical producer, or fertilizer trading enterprise with direct technical need for imported raw materials.',
  },
  {
    code: 'D',
    label: 'Local manufacturer / domestic distributor',
    description:
      'Primarily domestic producer/distributor; included for local supply chain mapping without verified direct import activity.',
  },
];

export interface PublicEvidenceCompany {
  id: string;
  name: string;
  classification: PublicEvidenceClass;
  /** Arabic legal name - only when an official registration source gave it. Omitted = NPV. */
  nameAr?: string;
  /** Location - only when the source established it. Omitted = NPV. */
  location?: string;
  /** Publicly described role and product relevance. */
  role: string;
  /** Class and evidence, including what is NOT verified. */
  evidence: string;
}

export const PUBLIC_EVIDENCE_PROSPECTS: PublicEvidenceCompany[] = [
  {
    id: 'al-ashkar',
    name: 'Al Ashkar Trading & Agencies',
    classification: 'C',
    role:
      'Fertilizer and agricultural-input import/export and distribution role reported by a secondary market source; no product-grade or shipment evidence.',
    evidence: 'C - market-map lead only.',
  },
  {
    id: 'kayan',
    name: 'KAYAN',
    classification: 'C',
    role:
      'Fertilizer/agrochemical import-export and distribution role reported; no named shipment or country-of-origin link.',
    evidence: 'C - market-map lead only.',
  },
  {
    id: 'agrilife',
    name: 'AgriLife',
    classification: 'C',
    role:
      'Described as producing, importing and distributing agricultural inputs, including fertilizers; the claim is not supported by an accessible bill of lading or product-origin record.',
    evidence: 'C - secondary-source profile, not a verified importer.',
  },
  {
    id: 'el-saied',
    name: 'El Saied',
    classification: 'C',
    role: 'Agricultural-product trading and distribution role reported; exact fertilizer products and import activity are NPV.',
    evidence: 'C - market-map lead only.',
  },
  {
    id: 'mkg',
    name: 'MKG',
    classification: 'C',
    role: 'Agricultural-input distribution portfolio reportedly includes fertilizers; no product-level import proof.',
    evidence: 'C - market-map lead only.',
  },
  {
    id: 'el-sayad-group',
    name: 'El-Sayad Group',
    classification: 'C',
    role: 'Broad trading/distribution role reported; fertilizer import activity and exact products are NPV.',
    evidence: 'C - market-map lead only.',
  },
  {
    id: 'alkarma',
    name: 'Alkarma Group AG',
    classification: 'C',
    location: 'Maadi and Alexandria mentioned in directory listings; not independently verified.',
    role:
      'A company directory describes marketing/export of rock phosphate, urea, TSP, SSP, MAP, DAP, NPK and sulphur. That is not proof of imports into Egypt.',
    evidence: 'C - trading lead, not importer evidence. Directory and website claim.',
  },
  {
    id: 'mediterranean-fertilizers',
    name: 'Mediterranean Fertilizers - Sharkia Holding Group',
    classification: 'B',
    location: 'Egyptian operating footprint; exact office NPV.',
    role:
      'Company page describes international fertilizer/raw-material trading, including urea, DAP, SSP, TSP, MOP, SOP and sulphur, and states that trade moves in bulk vessels and containers. Its described flows are export-oriented; Egyptian imports are not established.',
    evidence: 'B for publicly described international sourcing/trading only - not a confirmed Egyptian importer.',
  },
  {
    id: 'misr-phosphate',
    name: 'Misr Phosphate Company',
    classification: 'C',
    location: 'Ain Sokhna is the reported site of a planned DAP/MAP/NPK complex and planned acid facilities.',
    role:
      'Phosphate-rock producer associated with a planned fertilizer complex. This is a fertilizer-project strategic raw-material procurement lead, not evidence of fertilizer or raw-material imports by the company.',
    evidence: 'C - project-stage buyer prospect.',
  },
];

export const PUBLIC_EVIDENCE_LOCAL: PublicEvidenceCompany[] = [
  {
    id: 'abu-qir',
    name: 'Abu Qir Fertilizers and Chemical Industries Co.',
    classification: 'D',
    location: 'NPV in sources reviewed.',
    role: "Identified among Egypt's key domestic fertilizer producers; exact grades and imported inputs were not tied to a shipment.",
    evidence: 'D - local manufacturer.',
  },
  {
    id: 'mopco',
    name: 'Miser Fertilizers Production Company (MOPCO)',
    classification: 'D',
    location: 'NPV in sources reviewed.',
    role: "Identified among Egypt's key domestic fertilizer producers; company-level imports of any fertilizer or raw material are NPV.",
    evidence: 'D - local manufacturer.',
  },
  {
    id: 'alexfert',
    name: 'Alexandria Fertilizers Company (AlexFert)',
    classification: 'D',
    location: 'NPV in sources reviewed.',
    role: "Identified among Egypt's key domestic fertilizer producers; no named import record surfaced.",
    evidence: 'D - local manufacturer.',
  },
  {
    id: 'efc',
    name: 'Egyptian Fertilizers Company (EFC)',
    classification: 'D',
    location: 'NPV in sources reviewed.',
    role: "Identified among Egypt's key domestic fertilizer producers; imported-product links are NPV.",
    evidence: 'D - local manufacturer.',
  },
  {
    id: 'kima',
    name: 'Egyptian Chemical Industries (KIMA)',
    classification: 'D',
    location: 'NPV in sources reviewed.',
    role: "Identified among Egypt's key domestic fertilizer producers; no company-level import evidence surfaced.",
    evidence: 'D - local manufacturer.',
  },
  {
    id: 'helwan-fert',
    name: 'Helwan Fertilizers Company',
    classification: 'D',
    location: 'NPV in sources reviewed.',
    role: "Identified among Egypt's key domestic fertilizer producers; no company-level import evidence surfaced.",
    evidence: 'D - local manufacturer.',
  },
  {
    id: 'ncic',
    name: 'El Nasr Company for Intermediate Chemicals (NCIC)',
    classification: 'D',
    location: 'NPV in sources reviewed.',
    role: "Identified among Egypt's key domestic fertilizer producers; no company-level import evidence surfaced.",
    evidence: 'D - local manufacturer.',
  },
  {
    id: 'ebic',
    name: 'Egypt Basic Industries Corporation (EBIC)',
    classification: 'D',
    role: 'Listed by a secondary market source as an ammonia/fertilizer platform; individual import activity is NPV.',
    evidence: 'D - market-map entry, not an importer.',
  },
  {
    id: 'evergrow',
    name: 'Evergrow for Specialty Fertilizers',
    classification: 'D',
    location: 'Abu Rawash is stated in a company directory; not independently verified.',
    role:
      "Argus reported Evergrow's planned SOP-capacity expansion. A separate directory lists MAP, DAP, MKP, calcium nitrate and NPK products, but those grades were not independently verified here.",
    evidence: 'D - local producer, not a confirmed importer.',
  },
  {
    id: 'n-fert',
    name: 'N-Fert',
    classification: 'D',
    location: 'Sadat City is reported for its SOP site.',
    role:
      'Argus described existing water-soluble SOP capacity and planned expansion into water-soluble and granular SOP. The reported plans are not proof of current commissioning or imports.',
    evidence: 'D - local producer/planned expansion.',
  },
  {
    id: 'efic',
    name: 'Egyptian Financial & Industrial Co. (EFIC)',
    classification: 'D',
    location: 'Ain Sokhna was the reported planned site.',
    role:
      'Argus reported a planned water-soluble SOP plant; current operating status and import activity are NPV.',
    evidence: 'D - local producer/project.',
  },
  {
    id: 'seeva',
    name: 'Seeva Industry',
    classification: 'D',
    location: 'Kafr El-Sheikh, per company website.',
    role:
      'Company describes contract manufacturing of water-soluble and liquid NPK fertilizers. This is local manufacturing, not evidence of imports. Website: seevaindustry.com.',
    evidence: 'D - local manufacturer.',
  },
  {
    id: 'gizatec',
    name: 'Giza Fertilizers Manufacturing Co. (GizaTec)',
    classification: 'D',
    location: 'A Cairo/Obour address appears in a directory; not independently verified.',
    role: 'Listed as a fertilizer manufacturer; exact grades, import activity and shipment data are NPV.',
    evidence: 'D - directory-level lead.',
  },
  {
    id: 'kafr-el-zayat',
    name: 'Kafr El Zayat Pesticides & Chemicals Co.',
    classification: 'D',
    role:
      'Reported as a local crop-protection/fertilizer manufacturing and distribution business; no fertilizer import record surfaced.',
    evidence: 'D - market-map entry.',
  },
  {
    id: 'abu-zaabal',
    name: 'Abu Zaabal Fertilizers & Chemicals Co.',
    classification: 'D',
    role: 'Reported as a phosphate-fertilizer producer; no import evidence surfaced.',
    evidence: 'D - market-map entry.',
  },
  {
    id: 'green-magic',
    name: 'Green Magic',
    classification: 'D',
    role: 'Reported as a local fertilizer-solutions producer; grades and import activity are NPV.',
    evidence: 'D - market-map entry.',
  },
  {
    id: 'hagrpota',
    name: 'Hagrpota',
    classification: 'D',
    role: 'Reported as an organic fertilizer/compost producer-distributor; no imported-product evidence surfaced.',
    evidence: 'D - market-map entry.',
  },
  {
    id: 'el-nasr-mining',
    name: 'El Nasr Mining Company',
    classification: 'D',
    role:
      'Described in industry reporting as a phosphate-mining participant. It should not be confused with NCIC; neither entity is verified here as a fertilizer importer.',
    evidence: 'D - local mining/input company.',
  },
];

export const PUBLIC_EVIDENCE_COMPANIES: PublicEvidenceCompany[] = [
  ...PUBLIC_EVIDENCE_PROSPECTS,
  ...PUBLIC_EVIDENCE_LOCAL,
];

export const PUBLIC_EVIDENCE_DB_QUALIFICATION =
  'The C/D entries are prospects and market-map companies, not verified buyers for any specific imported fertilizer. No company-specific supplier, country of origin, import date, recurring frequency, quantity, packaging, import port, public business email, phone or LinkedIn was verified for these entries. Names and roles from market directories should be checked against Egyptian commercial registration before outreach. Similar spellings such as El Saied and El-Sayad have not been merged because legal-entity identifiers were not available.';

/* ----------------------------------------------------------------------------
 * 2. Egyptian fertilizer import baseline: 2024 (UN Comtrade / UNdata extract)
 * -------------------------------------------------------------------------- */

export interface ImportBaselineRow {
  id: string;
  product: string;
  hs: string;
  /** 2024 reported import value in USD. */
  valueUsd: number;
  /** 2024 reported quantity in tonnes, or null when the record had no quantity. */
  quantityTonnes: number | null;
  /** What can safely be concluded - with the caveats kept from the source. */
  conclusion: string;
}

export const EGYPT_IMPORT_BASELINE_2024: ImportBaselineRow[] = [
  {
    id: 'urea',
    product: 'Urea',
    hs: '3102.10',
    valueUsd: 66_372,
    quantityTonnes: 163.5,
    conclusion: 'A small reported urea import line; no importer or origin identified.',
  },
  {
    id: 'ammonium-sulphate',
    product: 'Ammonium sulphate',
    hs: '3102.21',
    valueUsd: 1_530_000,
    quantityTonnes: 6_566.2,
    conclusion: 'National imports are recorded; importer and origin are NPV.',
  },
  {
    id: 'ammonium-nitrate',
    product: 'Ammonium nitrate',
    hs: '3102.30',
    valueUsd: 4_019_000,
    quantityTonnes: 9_668.2,
    conclusion: 'National imports are recorded; importer, grade and origin are NPV.',
  },
  {
    id: 'uan',
    product: 'UAN',
    hs: '3102.80',
    valueUsd: 104_284,
    quantityTonnes: 358.5,
    conclusion: 'National imports are recorded; importer and origin are NPV.',
  },
  {
    id: 'other-nitrogenous',
    product: 'Other nitrogenous lines shown in the extract',
    hs: '3102.x',
    valueUsd: 557_000,
    quantityTonnes: 646.1,
    conclusion: 'Too broad to assign to CAN, calcium nitrate or another specific grade.',
  },
  {
    id: 'phosphatic-nec',
    product: 'Phosphatic fertilizer, "n.e.c." line shown',
    hs: '3103.x',
    valueUsd: 72_764,
    quantityTonnes: 152.3,
    conclusion: 'Does not provide a usable DAP/MAP/TSP/SSP split.',
  },
  {
    id: 'mop',
    product: 'MOP / potassium chloride',
    hs: '3104.20',
    valueUsd: 104_206_000,
    quantityTonnes: 285_426.4,
    conclusion:
      'The largest clearly quantified single product lane in this extract; buyer, origin, port and cargo mode are NPV.',
  },
  {
    id: 'sop',
    product: 'SOP / potassium sulphate',
    hs: '3104.30',
    valueUsd: 32_168_000,
    quantityTonnes: null,
    conclusion: 'Value is reported, but quantity, importer, origin and shipment mode are NPV.',
  },
  {
    id: 'npk',
    product: 'NPK',
    hs: '3105.20',
    valueUsd: 10_827_000,
    quantityTonnes: 12_064.0,
    conclusion: 'National imports are reported; individual formulations and buyers are NPV.',
  },
  {
    id: 'np',
    product: 'NP fertilizers, HS 3105 line shown',
    hs: '3105.5x',
    valueUsd: 340_000,
    quantityTonnes: 547.6,
    conclusion: 'Not enough detail to establish grade or importer.',
  },
  {
    id: 'pk',
    product: 'PK fertilizers, HS 3105 line shown',
    hs: '3105.60',
    valueUsd: 2_153_000,
    quantityTonnes: 1_320.5,
    conclusion: 'Not enough detail to establish grade or importer.',
  },
  {
    id: 'other-hs3105',
    product: 'Other HS 3105 fertilizers',
    hs: '3105.90',
    valueUsd: 102_231_000,
    quantityTonnes: 51_731.9,
    conclusion:
      'Broad residual category; do not treat it as a specific micronutrient, MAP, DAP or NPK flow.',
  },
];

export const IMPORT_BASELINE_CONTEXT = {
  totalHs31Imports2024Usd: 296_200_000,
  hs3102Exports2024: {
    tonnes: 3_543_000,
    usd: 1_552_000_000,
    note:
      'Broad nitrogenous category, not a urea-only figure, and it must not be confused with imports.',
  },
  sourceNote:
    'These are national-level import records, not company-level transactions. Values and weights are the 2024 Egypt records surfaced in UN Comtrade / UNdata. A blank quantity means no quantity was present in the retrieved record; it does not mean zero.',
};

export const HS_SCREENING_CODES: { group: string; codes: string }[] = [
  { group: 'Nitrogen', codes: '3102.10 urea; 3102.21 ammonium sulphate; 3102.30 ammonium nitrate; 3102.40 CAN; 3102.80 UAN.' },
  { group: 'Phosphatic', codes: '3103.11 TSP; 3103.19 SSP and other superphosphates.' },
  { group: 'Potassic', codes: '3104.20 MOP; 3104.30 SOP.' },
  {
    group: 'Compound',
    codes:
      '3105.20 NPK; 3105.30 DAP; 3105.40 MAP; 3105.51/3105.59 other NP; 3105.60 PK; 3105.90 other fertilizers.',
  },
];

export const HS_SCREENING_NOTE =
  "These are screening codes, not a ruling on Egypt's national tariff subdivisions. For products below Chapter 31 use separate chemical headings as well: magnesium sulphate HS 2833.21, copper sulphate 2833.25, other metal sulphates such as zinc/iron/manganese sulphate generally 2833.29, and boric acid 2810. Calcium nitrate and ammonium/calcium nitrate mixtures can fall under different headings depending on composition; potassium phosphate/MKP and chelated micronutrients also require classification by formulation. Verify the Egyptian tariff line against composition, use and packaging before attributing a shipment to a fertilizer product.";

export const IMPORT_BASELINE_GAP_NOTE =
  'The retrieved 2024 extract did not expose separate usable import values for DAP, MAP, TSP or SSP. That is a data gap, not evidence of zero imports.';

/* ----------------------------------------------------------------------------
 * 3. Country-of-origin and supplier-country matrix
 * -------------------------------------------------------------------------- */

export interface OriginShare {
  country: string;
  sharePct: number;
  approxValueUsdM: number;
}

export const HS3105_ORIGIN_2024: {
  totalUsdM: number;
  totalTonnes: number;
  rows: OriginShare[];
  note: string;
} = {
  totalUsdM: 123.7,
  totalTonnes: 75_630,
  rows: [
    { country: 'China', sharePct: 18.2, approxValueUsdM: 22.5 },
    { country: 'Spain', sharePct: 16.8, approxValueUsdM: 20.8 },
    { country: 'Russia', sharePct: 12.6, approxValueUsdM: 15.6 },
    { country: 'Chile', sharePct: 6.5, approxValueUsdM: 8.0 },
    { country: 'Jordan', sharePct: 6.2, approxValueUsdM: 7.7 },
  ],
  note:
    'A useful broad HS 3105 supplier-country signal from a market report based on trade data - not a product-specific origin list. It does not separate NPK from DAP, MAP, NP, PK or other HS 3105 lines, and it does not identify Egyptian importers.',
};

export const VOLZA_SUMMARY = {
  shipments: 217,
  buyers: 35,
  suppliers: 55,
  leadingSources: ['United States', 'Turkey', 'Russia'],
  note:
    'Aggregate platform view only - not a country-by-product matrix and not a company-level origin proof. The public page reports buyer/supplier counts but does not expose named buyers in the visible examples.',
};

export const VISIBLE_SHIPMENT_EXAMPLES = {
  origins: ['United States', 'Mexico'],
  note:
    'Volza visible 2025 examples: a U.S.-origin compound fertilizer entry and a Mexico-origin Nutrihumus entry. Buyer name and destination port are not shown. Evidence of some reported shipments to Egypt, not named Egyptian buyers or verified port/mode details.',
};

export const ORIGIN_INTERPRETATION =
  'China, Spain, Russia, Chile and Jordan are evidenced here as supplier/exporter countries for the broad 2024 HS 3105 category. The United States, Turkey and Russia appear in Volza\'s overall fertilizer-supply summary; the visible shipment examples include the United States and Mexico. The sources reviewed do not verify Egypt-specific product origins for Morocco, Saudi Arabia, India, Tunisia, Algeria, Belgium, the Netherlands, Germany, Italy, France, Norway, Finland or Ukraine at the product-and-company level.';

/* ----------------------------------------------------------------------------
 * 4. Product-based importer and buyer lists
 * -------------------------------------------------------------------------- */

export interface ProductEvidenceRow {
  id: string;
  product: string;
  /** The source found no named A-class importer for any of these products. */
  namedAClassImporter: 'None';
  prospects: string;
  evidence: string;
}

export const PRODUCT_EVIDENCE_ROWS: ProductEvidenceRow[] = [
  {
    id: 'map',
    product: 'MAP, agricultural and technical-grade MAP 12-61-0',
    namedAClassImporter: 'None',
    prospects:
      'General C-class distribution leads: Al Ashkar, KAYAN, AgriLife, El Saied and MKG. Evergrow is listed as a local MAP producer in a directory, not an importer.',
    evidence:
      'A public buyer inquiry requests MAP 12-61-0, one 20-foot container, CIF Dekheila, looking for worldwide suppliers. It does not identify a legal company or confirm a completed shipment.',
  },
  {
    id: 'dap',
    product: 'DAP 18-46-0',
    namedAClassImporter: 'None',
    prospects:
      'General C-class distribution leads above; Evergrow is directory-listed for DAP. Misr Phosphate is associated with a planned DAP/MAP/NPK project, not an import record.',
    evidence:
      'No separate company/origin-linked DAP import record surfaced. (The source table labels this row "MAP 18-46-0"; the surrounding analysis is about DAP.)',
  },
  {
    id: 'mkp',
    product: 'MKP 0-52-34',
    namedAClassImporter: 'None',
    prospects:
      'Evergrow is listed as a local MKP producer; general C-class distributor leads are not product-specific.',
    evidence: 'No Egypt buyer/origin-linked MKP import evidence surfaced.',
  },
  {
    id: 'urea',
    product: 'Urea 46%',
    namedAClassImporter: 'None',
    prospects:
      'Local nitrogen-producer prospects: Abu Qir, MOPCO, AlexFert, EFC, KIMA, Helwan Fertilizers and NCIC; these are manufacturers, not verified importers.',
    evidence: 'UNdata reports 163.5 tonnes of urea imports in 2024; the line does not identify an importer or origin.',
  },
  {
    id: 'ammonium-sulphate',
    product: 'Ammonium sulphate, granular/crystalline',
    namedAClassImporter: 'None',
    prospects: 'C-class distributor leads above; no company\'s AS import is verified.',
    evidence: 'National 2024 import line: 6,566.2 tonnes / US$1.530m; origin and importer NPV.',
  },
  {
    id: 'an-can-uan',
    product: 'Ammonium nitrate 33-33.5%, CAN and UAN',
    namedAClassImporter: 'None',
    prospects:
      'Nitrogen producers above are D-class local manufacturers; distributors are C-class prospects only.',
    evidence:
      '2024 data show 9,668.2 tonnes of AN and 358.5 tonnes of UAN. CAN and calcium nitrate were not separately established in the retrieved extract.',
  },
  {
    id: 'calcium-nitrate',
    product: 'Calcium nitrate',
    namedAClassImporter: 'None',
    prospects:
      'Evergrow appears in a directory as a local producer; this is not an import record.',
    evidence: 'No distinct company/origin-linked import evidence surfaced.',
  },
  {
    id: 'mop',
    product: 'MOP / potassium chloride',
    namedAClassImporter: 'None',
    prospects:
      'C-class distributor/trader leads and local NPK/specialty manufacturers are prospects, not verified MOP importers.',
    evidence:
      'The 2024 national line is 285,426.4 tonnes / US$104.206m. The data do not provide importer, origin, packaging, port or vessel mode.',
  },
  {
    id: 'sop',
    product: 'SOP / granular and water-soluble SOP',
    namedAClassImporter: 'None',
    prospects:
      'Evergrow and N-Fert are reported local producers; EFIC had a reported planned water-soluble SOP plant. Their local production is not proof of imports.',
    evidence:
      'The 2024 national line reports US$32.168m but no quantity. Supplier country and shipment mode are NPV.',
  },
  {
    id: 'npk',
    product: 'NPK, NP, PK and water-soluble/specialty fertilizers',
    namedAClassImporter: 'None',
    prospects:
      'C-class distribution leads; Seeva describes local water-soluble/liquid NPK contract manufacturing; GizaTec is directory-listed as a local manufacturer.',
    evidence:
      '2024 records include 12,064.0 tonnes of HS 3105.20 NPK and a broad HS 3105 residual category. The broader 2024 HS 3105 country shares are not an NPK-only origin matrix.',
  },
  {
    id: 'zinc-sulphate',
    product: 'Zinc sulphate',
    namedAClassImporter: 'None',
    prospects:
      'No product-specific Egyptian importer identified. General C-class agricultural-input traders are leads only.',
    evidence: 'No company-level or product-origin import record surfaced.',
  },
  {
    id: 'ferrous-sulphate',
    product: 'Ferrous / iron sulphate',
    namedAClassImporter: 'None',
    prospects: 'No product-specific Egyptian importer identified; no grade or buyer link verified.',
    evidence: 'No company-level or product-origin import record surfaced.',
  },
  {
    id: 'manganese-sulphate',
    product: 'Manganese sulphate',
    namedAClassImporter: 'None',
    prospects: 'No product-specific Egyptian importer identified.',
    evidence: 'No company-level or product-origin import record surfaced.',
  },
  {
    id: 'magnesium-sulphate',
    product: 'Magnesium sulphate',
    namedAClassImporter: 'None',
    prospects: 'No product-specific Egyptian importer identified.',
    evidence: 'No company-level or product-origin import record surfaced.',
  },
  {
    id: 'copper-sulphate',
    product: 'Copper sulphate',
    namedAClassImporter: 'None',
    prospects: 'No product-specific Egyptian importer identified.',
    evidence: 'No company-level or product-origin import record surfaced.',
  },
  {
    id: 'boric-chelates',
    product: 'Boric acid, boron fertilizers and EDTA/other chelates',
    namedAClassImporter: 'None',
    prospects:
      'No company-level product link verified. General specialty-input distributors are C-class leads only.',
    evidence: 'No product-origin or shipment data surfaced in the sources reviewed.',
  },
];

export const MAP_DEMAND_LEAD = {
  product: 'MAP 12-61-0',
  detail: 'One 20-foot container, CIF Dekheila, worldwide suppliers.',
  contactShown: 'Osama Hegab',
  caveat:
    'The listing displays a contact name but no verified importing company or completed purchase. Treat this as an unqualified lead, not an importer record.',
};

/* ----------------------------------------------------------------------------
 * 5. Priority buyer shortlist for AM LOGISTICS
 * -------------------------------------------------------------------------- */

export interface PriorityProspect {
  rank: number;
  prospect: string;
  classification: string;
  why: string;
  notVerified: string;
}

export const PRIORITY_PROSPECTS_NOTE =
  'Ranking by commercial fit and potential logistics relevance, not documented company shipment size. No named company here has a verified importer-level bill of lading in the accessible evidence.';

export const PRIORITY_PROSPECTS: PriorityProspect[] = [
  {
    rank: 1,
    prospect: 'Al Ashkar Trading & Agencies, KAYAN and AgriLife',
    classification: 'C',
    why:
      'The strongest named distributor/import-trader leads in the secondary market map. They may be relevant for specialty, compound and agricultural-input sourcing.',
    notVerified:
      'No product-specific shipment, supplier, origin, quantity, port, current contact or import frequency.',
  },
  {
    rank: 2,
    prospect: 'The MOP import channel - buyer identity not established',
    classification: 'No named classifiable buyer',
    why:
      'MOP is the largest quantified fertilizer import lane in the 2024 data: 285,426.4 tonnes / US$104.206m. This is the strongest product-level reason to investigate bulk and container buying channels.',
    notVerified:
      'No named consignee, origin, port or bulk-vessel record. National volume alone does not prove any one buyer procures a vessel.',
  },
  {
    rank: 3,
    prospect: 'Evergrow, N-Fert and EFIC',
    classification: 'D',
    why:
      'Argus reported existing or planned Egyptian SOP production and capacity expansion, making these relevant for raw-material, equipment or complementary specialty-sourcing discussions.',
    notVerified:
      'They are local producers; no imported feedstock, finished-product import, purchase frequency or current plant status was verified.',
  },
  {
    rank: 4,
    prospect: 'Misr Phosphate',
    classification: 'C',
    why:
      'Industry reporting describes a planned Ain Sokhna DAP/MAP/NPK project, including a 600,000 t/y DAP plant and large acid capacity. This is a strategic industrial-procurement lead.',
    notVerified:
      'The cited report was from November 2025 and described construction as planned for Q2 2026. Current project status, tendering, imports and supplier relationships are NPV.',
  },
  {
    rank: 5,
    prospect: 'Seeva Industry',
    classification: 'D',
    why:
      'The company describes local contract manufacturing of water-soluble and liquid NPK; it could be relevant for ingredient sourcing or inbound logistics discussions.',
    notVerified: 'No specific imported ingredient, foreign supplier, quantity or port was verified.',
  },
  {
    rank: 6,
    prospect: 'El Saied, MKG, El-Sayad Group and Kafr El Zayat',
    classification: 'C/D',
    why: 'Potential distribution or formulation-channel leads in the secondary market map.',
    notVerified:
      'No specific product imports or shipment sizes are verified; the roles should be confirmed directly.',
  },
];

export const PRIORITY_PRODUCT_LANES: { id: string; title: string; detail: string }[] = [
  {
    id: 'mop',
    title: 'MOP',
    detail:
      'Largest quantified import opportunity in the 2024 extract; test both bulk and FCL channels, but do not pitch full-vessel procurement as an established buyer requirement.',
  },
  {
    id: 'hs3105',
    title: 'Broad HS 3105 / mixed fertilizers',
    detail:
      '2024 data indicate 75,630 tonnes and US$123.7m across a broad category; reported supplier countries include China, Spain, Russia, Chile and Jordan. This is not an NPK-only figure.',
  },
  {
    id: 'sulphur',
    title: 'Sulphur for industrial processing',
    detail:
      'Egypt reportedly imported 430,000 tonnes of sulphur in 2024. This is a national raw-material flow, not a named fertilizer-company purchase.',
  },
  {
    id: 'map',
    title: 'Specialty MAP 12-61-0',
    detail:
      'One public one-container request provides a specific FCL lead to qualify, but not a completed shipment.',
  },
  {
    id: 'as-an',
    title: 'AS and AN',
    detail:
      'National 2024 imports are recorded, but the importer names and product origins are not.',
  },
];

/* ----------------------------------------------------------------------------
 * 6. Logistics opportunity map
 * -------------------------------------------------------------------------- */

export interface OpportunityLane {
  id: string;
  lane: string;
  evidence: string;
  implication: string;
  limits: string;
}

export const OPPORTUNITY_LANES: OpportunityLane[] = [
  {
    id: 'map',
    lane: 'MAP 12-61-0',
    evidence: 'Public buyer inquiry specifies one 20-foot container, CIF Dekheila.',
    implication:
      'A concrete FCL-sized lead to qualify: verify company name, target date, packaging, HS code, discharge terms and whether the inquiry is still active.',
    limits:
      'It is an inquiry, not a verified shipment; no loading port, importer legal name or recurring demand is shown.',
  },
  {
    id: 'specialty-compound',
    lane: 'Other specialty/compound fertilizers',
    evidence:
      "Volza's visible Egypt page lists 2025 U.S.-origin compound fertilizer and Mexico-origin fertilizer examples.",
    implication:
      'Supports prospecting for packaged or containerized fertilizer lanes and alternative supplier origins.',
    limits:
      'Buyer identity, container count, actual port and exact freight terms are not visible in the cited examples.',
  },
  {
    id: 'mop',
    lane: 'MOP',
    evidence: '285,426.4 tonnes of national imports reported for 2024.',
    implication: 'A strong national-volume lead for bulk-vessel and FCL investigation.',
    limits:
      'No bill-of-lading evidence in the reviewed material establishes actual cargo mode, port or vessel parcel size.',
  },
  {
    id: 'sop',
    lane: 'SOP',
    evidence: '2024 value of US$32.168m; quantity not reported.',
    implication:
      'Follow up with local specialty producers and distributors about imported feedstocks or imported grades not made locally.',
    limits: 'No quantity, port, buyer or packaging evidence. Local production is also reported.',
  },
  {
    id: 'sulphur',
    lane: 'Sulphur / phosphate-project inputs',
    evidence:
      "Egypt reportedly imported 430,000 tonnes of sulphur in 2024; Misr Phosphate's reported project includes a large sulphuric-acid facility.",
    implication: 'A potential industrial bulk-sourcing lane for investigation.',
    limits:
      "The national sulphur flow is not linked to a named fertilizer company; the project's current status and procurement plan are NPV.",
  },
  {
    id: 'port-coverage',
    lane: 'Port coverage',
    evidence: 'Dekheila is named as the destination in the public MAP inquiry.',
    implication: 'Treat Dekheila as a lead-specific destination to verify.',
    limits:
      'No other inbound Egyptian fertilizer port was verified for an identifiable buyer in the sources reviewed.',
  },
];

export const OPERATIONAL_CONCLUSION =
  'No reviewed record supports stating that a named Egyptian buyer uses bulk vessels, buys full-vessel parcels, imports recurring monthly quantities or receives fertilizer through a particular port. The MOP and sulphur national totals make bulk-logistics investigation commercially reasonable, but the mode and buyer must be confirmed before quoting as an established pattern.';

/* ----------------------------------------------------------------------------
 * 7. Source register and limitations
 * -------------------------------------------------------------------------- */

export interface PublicEvidenceSource {
  id: string;
  label: string;
  detail: string;
}

export const PUBLIC_EVIDENCE_SOURCES: PublicEvidenceSource[] = [
  { id: 'comtrade', label: 'UN Comtrade / UNdata', detail: '2024 Egyptian product-level import values and weights; country-level, not importer-level.' },
  { id: 'wits', label: 'World Bank WITS / Comtrade', detail: '2024 HS 31 import total and HS 3102 export data. The export line is explicitly kept separate from import claims.' },
  { id: 'gtaic', label: 'GTAIC market report', detail: '2024 broad HS 3105 mixed-fertilizer value, volume and supplier-country shares; useful for country-level direction, not company attribution.' },
  { id: 'volza', label: 'Volza', detail: 'Recent shipment-database summary and visible examples; free content does not provide the named Egyptian buyers needed for an A classification. Volza advertises paid access to broader shipment data.' },
  { id: 'go4worldbusiness', label: 'Go4WorldBusiness', detail: 'Public MAP 12-61-0 buyer inquiry; user-posted inquiry, not proof of purchase.' },
  { id: 'amcham', label: 'American Chamber of Commerce in Egypt', detail: 'Industry-level producer list.' },
  { id: 'argus', label: 'Argus', detail: 'Reported Egyptian SOP producers and capacity plans.' },
  { id: 'world-fertilizer', label: 'World Fertilizer / Argus', detail: 'Misr Phosphate project details and plans; current implementation status is not verified here.' },
  { id: 'bc-insight', label: 'BC Insight', detail: 'National sulphur-import context for 2024.' },
  { id: 'company-directories', label: 'Company and directory sources', detail: 'Seeva and Mediterranean Fertilizers company pages, plus lower-confidence company-list and market-benchmarking pages used only to discover prospects.' },
];

export const PUBLIC_EVIDENCE_GAPS =
  'The evidence reviewed does not include a purchased consignee-level dataset from ImportGenius, Panjiva, Trademo or Volza, nor Egyptian customs importer microdata. The public records surfaced do not provide a complete named-buyer list for 2024-2026. Arabic legal-name validation is also outstanding; those names are marked NPV rather than guessed.';

export const PUBLIC_EVIDENCE_NEXT_STEP =
  "For AM LOGISTICS, the next verification step should be to obtain a named-buyer shipment extract or customs-backed records and confirm each candidate's Egyptian legal entity, product HS code, certificate-of-origin country, last import date, port, packing and mode. Until that is done, the company list is a prospect database, not a list of confirmed Egyptian fertilizer importers.";

/* ----------------------------------------------------------------------------
 * Presentation helper
 * -------------------------------------------------------------------------- */

/** USD in the brief's own style: US$66,372 / US$1.530m / US$104.206m. */
export function formatUsd(n: number): string {
  if (n >= 1_000_000) {
    const m = (n / 1_000_000).toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
    return `US$${m}m`;
  }
  return `US$${n.toLocaleString('en-US')}`;
}
