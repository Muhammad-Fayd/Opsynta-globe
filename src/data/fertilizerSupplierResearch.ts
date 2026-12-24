/**
 * Supplier research - MAP / MKP manufacturers and suppliers (R1 + R2).
 * Review date: 22 December 2026.
 *
 * Transcribed from the supplied research document. It is procurement research
 * about Chinese and global MAP/MKP producers - not Egyptian importer data
 * (that lives in fertilizerPublicEvidence.ts).
 *
 * HONESTY RULES (kept from the source):
 * - No public register proves every factory, so the list is the widest
 *   inventory possible from reviewed public sources, NOT exhaustive.
 * - Phone/email data are as published on the referenced pages and were not
 *   verified by an actual call.
 * - "Not publicly verified" is used instead of guessing.
 * - Companies appear ONCE here; entries documented in both R1 and R2 are
 *   merged, with `documentedIn` recording the provenance.
 * - No source found any of these suppliers exporting MAP/MKP to Egypt.
 */

export const SUPPLIER_RESEARCH_AS_OF = '22 December 2026';

export const SUPPLIER_RESEARCH_TITLE = 'MAP / MKP manufacturers & suppliers - global survey';

export const SUPPLIER_RESEARCH_SUMMARY =
  'Procurement map for MAP (12-61-0 and granular grades) and MKP (0-52-34): Chinese factories and trading houses, producers outside China, contact data as published, and the qualification questions to ask before pricing a shipment.';

/* ----------------------------------------------------------------------------
 * Scope, limits and data-quality caveats (R1)
 * -------------------------------------------------------------------------- */

export const SUPPLIER_SCOPE_LIMITS: string[] = [
  'The maximum number of allowed searches (5) was used for this request, so coverage is incomplete - especially for producers outside China.',
  'Most data comes from B2B platforms (Made-in-China, TradeIndia, go4WorldBusiness, ExportersIndia) or company websites; some pages are old (dated 2015-2023). No email or phone was added that does not appear in the sources.',
  'No source found any evidence that these companies export MAP or MKP shipments to Egypt. The documented shipments go to the United States, India, Latin America, Jordan and South Africa - not Egypt.',
  'There is no unified public register that can prove every MAP/MKP factory in the world, so the supplier list is a broad inventory from reviewed public sources, not a exhaustive one. It may omit an unannounced factory or a company with no public website.',
  'Phone and email data are as published on the referenced pages and were not verified by an actual call. Where no number or email appeared, the entry says "not publicly verified" instead of guessing.',
];

export const SUPPLIER_DATA_QUALITY_NOTES: string[] = [
  'Some factory pages show phone numbers that are not the company\'s own - e.g. +91 numbers on go4WorldBusiness and ExportersIndia pages, not Lomon or YMPCC numbers.',
  'HS classification conflicts: pages mention HS 3105400000, 31052000 or 3105100000 for MAP/MKP. MAP is commonly 2835240000 and MKP 2835.24 / 3105.40 in several pages. Verify the classification before linking any shipment to the product.',
  'Production capacity is contradictory: 30,000 t monthly in one page, 30,000 t annually in another, 600,000 t annually in a third. Hanhao mentions 180,000 t. Shifang Hua Rong mentions 35,000 t annually in one place and 30,000 t in another place on the same page.',
  'A Lomon Panjiva record shows a shipment from California (West Minerals) under HTS 2835.25 dated 30 March 2025. The page mentions two products, so the record alone does not prove which product shipped.',
  'Lomon\'s Chengdu address and its +86 838 phone area code (Deyang/Mianzhu) do not match geographically - confirm who actually answers that number.',
];

export const MAP_CHINA_MARKET_CONTEXT = {
  volzaSuppliers: 246,
  volzaBuyers: '350+',
  period: 'March 2023 - February 2024',
  leadingExporters: ['Sichuan Lomon', 'Hubei Zhouxiang', 'Yatai Chemical'],
  combinedSharePct: 51,
  note:
    'Volza market context: 246 MAP suppliers in China and more than 350 buyers. In March 2023 - February 2024 the three named companies were responsible for 51% of Chinese MAP exports.',
};

/* ----------------------------------------------------------------------------
 * Canonical supplier directory - one entry per company, merged across R1/R2
 * -------------------------------------------------------------------------- */

export type SupplierTier = 'china_factory' | 'china_supplier' | 'global_producer' | 'historical_unverified';

export const SUPPLIER_TIER_LABEL: Record<SupplierTier, string> = {
  china_factory: 'China · factory / processing company',
  china_supplier: 'China · supplier (factory not confirmed)',
  global_producer: 'Outside China · producer / supplier',
  historical_unverified: 'Historical or insufficient evidence',
};

export const SUPPLIER_TIER_ORDER: SupplierTier[] = [
  'china_factory',
  'china_supplier',
  'global_producer',
  'historical_unverified',
];

export interface SupplierProduct {
  product: 'MAP' | 'MKP' | 'Other';
  detail?: string;
}

export interface FertilizerSupplier {
  id: string;
  name: string;
  aliases?: string[];
  country: string;
  /** Omitted when the source did not establish it. */
  location?: string;
  tier: SupplierTier;
  products: SupplierProduct[];
  /** Capacity, share, registration or trade claims - always attributed claims. */
  claims?: string[];
  /** Contact data exactly as published; never completed or guessed. */
  contacts?: string[];
  /** What the evidence supports and what it does not. */
  assessment: string;
  documentedIn: ('R1' | 'R2')[];
}

export const FERTILIZER_SUPPLIERS: FertilizerSupplier[] = [
  /* ---------------- China · factories / processing companies ---------------- */
  {
    id: 'sichuan-lomon',
    name: 'Sichuan Lomon Phosphorous Chemistry Co.',
    aliases: ['Lomon'],
    country: 'China',
    location: 'Mianzhu factory (Xinshi Industrial Zone), Sichuan; headquarters Chengdu',
    tier: 'china_factory',
    products: [
      { product: 'MAP' },
      { product: 'MKP' },
    ],
    claims: [
      'Volza mentions 1,093 shipments to 127 buyers up to August 2025.',
      'Panjiva mentions 48 American shipments.',
      'A Panjiva MKP shipment of 54,000 kg went to HINDCHEM CORPORATION in India on 28-11-2024.',
    ],
    contacts: [
      'HQ: 23 Gaopeng Road, Hi-Tech Zone, Chengdu 610041',
      'Phone: +86 838 610 0000',
      'Fax: +86 838 610 2428',
      'Website: lomon.com',
      'Email as printed (obfuscated): wxj (at) lomon.com',
    ],
    assessment:
      'MAP/MKP exporter with documented shipments to the United States and India - not to Egypt. The phone area code (0838) belongs to Deyang/Mianzhu while the HQ address is in Chengdu; verify who answers the number. Contact data as published, not verified.',
    documentedIn: ['R1', 'R2'],
  },
  {
    id: 'hubei-zhouxiang',
    name: 'Hubei Zhouxiang Chemical Co., Ltd',
    country: 'China',
    location: 'Hubei',
    tier: 'china_supplier',
    products: [{ product: 'MAP' }],
    claims: ['Second-largest Chinese MAP exporter in Volza with a 14% share and 19 shipments in March 2023 - February 2024.'],
    assessment: 'No contact data was published in the source - not publicly verified.',
    documentedIn: ['R1'],
  },
  {
    id: 'yatai-chemical',
    name: 'Yatai Chemical Corp.',
    country: 'China',
    location: 'Not specified in the source',
    tier: 'china_supplier',
    products: [{ product: 'MAP' }],
    claims: ['A 18% share in the same Volza period (as printed in the source).'],
    assessment: 'No contact data was published in the source - not publicly verified.',
    documentedIn: ['R1'],
  },
  {
    id: 'ympcc',
    name: 'Yichang Municipal Pacific Chemicals Co.',
    aliases: ['YMPCC'],
    country: 'China',
    location: 'Yichang, Hubei (ships via the Yangtze river)',
    tier: 'china_supplier',
    products: [{ product: 'MAP' }],
    claims: ['Claims 400,000 t/year shipped, 60,000 t capacity and 10,000 t monthly; MOQ 25 t.'],
    assessment:
      'Capacity claims are not independently verified. The company phone did not appear on the TradeIndia page; the number shown on go4World is not the company number.',
    documentedIn: ['R1'],
  },
  {
    id: 'hubei-e-zhong',
    name: 'Hubei E-Zhong Ecological Engineering Co., Ltd',
    country: 'China',
    location: 'Ezhong Phosphate Industrial Park, Linkuang Town, Zhongxiang, Hubei',
    tier: 'china_factory',
    products: [{ product: 'MAP', detail: 'Granular and powder grades listed (the printed grade figures are partly garbled - confirm before requesting).' }],
    claims: [
      'MAP capacity 150,000 t/year; exports 1-10%; main markets Southeast Asia, Middle East, Western Europe.',
      'Made-in-China listing shows further capacity claims, not independently audited.',
    ],
    contacts: [
      'Phone: +86 724 6901 156',
      'Fax: +86 726 6901 168',
      'Mobile: +86 130 3752 3247',
    ],
    assessment:
      'Product and contact data live on a commercial platform listing, not an official contact page verified by the researcher. The fax area code (0726) differs from the phone area code (0724) - confirm before relying on either. Contacts as published, not verified.',
    documentedIn: ['R1', 'R2'],
  },
  {
    id: 'hubei-huaxiangda',
    name: 'Hubei Huaxiangda Trading Co., Ltd',
    country: 'China',
    location: 'Hanjiawa Industry Park, Hubei',
    tier: 'china_supplier',
    products: [{ product: 'MAP' }],
    claims: [
      'Described as the trading/export arm of Hubei Xiangyun Group - not the factory itself.',
      'Claims MAP agricultural capacity of 900,000 t and a "largest factory" claim that is not supported by an independent source.',
    ],
    contacts: ['Contact form only'],
    assessment: 'Trading arm; independently unsupported capacity claim. Do not treat it as the manufacturing site.',
    documentedIn: ['R1', 'R2'],
  },
  {
    id: 'shijiazhuang-hanhao',
    name: 'Shijiazhuang Hanhao Trade Co., Ltd',
    aliases: ['HANHAO', 'Shijiazhuang HanHao', 'Han Hao Trade Co., Ltd'],
    country: 'China',
    location: 'Room 713, Build A, Diamond Plaza, Zhongshan Rd, Jianhua St, Shijiazhuang, Hebei; factory reportedly at Hanjiawa Industry Park',
    tier: 'china_supplier',
    products: [
      { product: 'MAP', detail: 'MAP 12-61-0' },
      { product: 'MKP', detail: 'MKP 0-52-34' },
    ],
    claims: [
      'MAP at US$513-610/t, MOQ 25 t. Exports to Japan, Korea, Pakistan, Mauritius, Jordan, Tanzania, Canada, Brazil and Uruguay - Egypt is not mentioned.',
      'MKP at US$680-1,200/t, MOQ 25 t, OEM with a 20ft minimum.',
    ],
    contacts: ['Sales: Elsa Ma', 'Website: sjzhhf.en.made-in-china.com', 'Phone not shown in the extract'],
    assessment:
      'Low qualification until the factory and specification are proven. The MAP values shown under "test result" do not match the declared 12-61-0 guarantee - request a recent COA from an independent laboratory and do not rely on the page specification alone.',
    documentedIn: ['R1', 'R2'],
  },
  {
    id: 'hebei-fuzhe-laize',
    name: 'Hebei Fuzhe Laize Industrial Co., Ltd',
    country: 'China',
    location: 'Shijiazhuang, Hebei; near the port of Tianjin',
    tier: 'china_supplier',
    products: [
      { product: 'MAP' },
      { product: 'MKP' },
      { product: 'Other', detail: 'DAP, SSP, TSP, SOP' },
    ],
    claims: ['Describes itself as a factory and mentions 45,000 t monthly capacity; another page classifies it as a trading company.'],
    contacts: ['Contact form only'],
    assessment: 'Factory status is contradictory (factory vs trading company) and unverified.',
    documentedIn: ['R1'],
  },
  {
    id: 'star-grace',
    name: 'Star Grace Mining Co., Ltd',
    aliases: ['Star Grace'],
    country: 'China',
    location: 'Shijiazhuang, Hebei; office in Dalian, Liaoning; production location unconfirmed',
    tier: 'china_supplier',
    products: [
      { product: 'MAP', detail: 'MAP 12-61-0' },
      { product: 'MKP' },
      { product: 'Other', detail: 'other phosphate and fertilizer products' },
    ],
    claims: [
      'Mentions MAP 12-61-0 exports as break bulk or containers to Mexico, Guatemala, Costa Rica, Chile, Ecuador, Colombia, Peru and South Africa - not Egypt.',
    ],
    contacts: [
      'Office address: 1 A-4-506 Ruanjing Center, Ruanjianyuan Road, Shahekou District, Dalian, Liaoning',
      'Phone: +86 186 9860 2699',
      'Fax: +86 411 8472 1630',
      'Email: maqqiewang@stargrace-chemical.com',
    ],
    assessment:
      'The published address is a Dalian office, not a proven factory address. Contact data as printed (the R2 extract renders the email differently) - verify before use.',
    documentedIn: ['R1', 'R2'],
  },
  {
    id: 'shifang-hua-rong',
    name: 'Shifang Hua Rong Chemical Co., Ltd',
    aliases: ['Hua Rong Technology'],
    country: 'China',
    location: 'Shifang, Sichuan',
    tier: 'china_factory',
    products: [
      { product: 'MAP', detail: 'MAP 12-61-0' },
      { product: 'MKP', detail: 'MKP 0-52-34' },
      { product: 'Other', detail: 'other phosphate products' },
    ],
    claims: [
      'Founded 2001; 5 production lines; annual capacity 100,000 t (company claims).',
      'HS 2835240000; loading ports listed: Chongqing, Qinzhou and Tianjin.',
      'Claims REACH registration and registration in Turkey.',
      'R1 records conflicting capacity figures (35,000 t in one place vs 30,000 t elsewhere on the same page).',
    ],
    contacts: [
      'Phone: +86 838 852 1858',
      'Fax: +86 838 852 0082',
      'Email: sales@schuarong.com',
      'Website: chemicalphosphate.com',
      'WhatsApp: +86 181 4251 0291',
    ],
    assessment:
      'R2 calls this the strongest Chinese opportunity for MAP 12-61-0 and MKP 0-52-34 because the site publishes direct product and contact data. Compare the product-page numbers with the contact page and verify the WhatsApp number by email or documents. Bag-size offers (25 kg / big bags) are a supplier offer, not proof of a shipment to Egypt. Capacity is a claim, not audited.',
    documentedIn: ['R1', 'R2'],
  },
  {
    id: 'sichuan-bestluck',
    name: 'Sichuan Bestluck Chemical Co., Ltd',
    country: 'China',
    location: 'Shifang Economic Development Zone (North Area), Sichuan',
    tier: 'china_supplier',
    products: [{ product: 'MKP', detail: 'MKP 0-52-34, purity at least 99%, 25 kg PP+PE packaging' }],
    contacts: ['Phone as printed (truncated in source): 133-6789-400', 'Email: info@cnbestluck.com'],
    assessment: 'Phone number is incomplete in the source - do not complete or guess the missing digits.',
    documentedIn: ['R1'],
  },
  {
    id: 'hebei-sanyuanjiuqi',
    name: 'Hebei Sanyuanjiuqi',
    country: 'China',
    location: 'No. 218 Yuxiang Street (city not clearly legible in the source)',
    tier: 'china_supplier',
    products: [{ product: 'MKP', detail: 'MKP at US$900-2,330/t; MOQ 25 t' }],
    claims: ['Founded 1997.'],
    contacts: ['No phone or email in the extract - contact via the form'],
    assessment: 'Listed under the R1 producer/exporter heading, but no contact data was published - factory status is unverified.',
    documentedIn: ['R1'],
  },
  {
    id: 'syfert',
    name: 'SYFERT (Fertilizer Co., Ltd)',
    country: 'China',
    location: 'Luancheng, Shijiazhuang, Hebei',
    tier: 'china_supplier',
    products: [{ product: 'MKP' }],
    claims: [
      '25-26 t per 20ft container; HS 2835240000.',
      'Exports to Korea, Japan, India, Vietnam, the Philippines, Africa and Mexico.',
    ],
    contacts: ['Website: stfert.com', 'Phone shown only partially in the source - not reproduced'],
    assessment: 'Export destinations are claimed, but the phone was truncated in the source and no complete contact was reproduced. Factory status unverified.',
    documentedIn: ['R1'],
  },
  {
    id: 'xingtai-ruijin',
    name: 'Xingtai Ruijin Import & Export Co., Ltd',
    country: 'China',
    location: 'Factories in Handan and Xingtai',
    tier: 'china_supplier',
    products: [{ product: 'MKP' }],
    claims: ['MKP at US$1,080-1,180/t; MOQ 27 t; HS 3105400000; total capacity claim 600,000 t/year.'],
    contacts: ['No phone or email in the extract'],
    assessment: 'Capacity is a company claim.',
    documentedIn: ['R1'],
  },
  {
    id: 'tianjin-shengta',
    name: 'Tianjin Shengta Chemical Co., Ltd',
    aliases: ['Shengtaifert'],
    country: 'China',
    location: 'Tianjin logistics area near the port',
    tier: 'china_supplier',
    products: [{ product: 'MKP', detail: 'MKP 0-52-34; 25/50 kg bags and 1000/1200 kg jumbo bags' }],
    claims: ['Founded 2000 per the page. Offers mixed FCL shipments; announcement published October 2026.'],
    contacts: ['Phone: +86 176 9594 9580', 'Website: stfert.com'],
    assessment: 'Product, packaging and contact are published; factory status is not independently verified.',
    documentedIn: ['R1'],
  },
  {
    id: 'tianjin-prosperous',
    name: 'Tianjin Prosperous Trading Co., Ltd',
    country: 'China',
    location: 'Tianjin',
    tier: 'china_supplier',
    products: [{ product: 'MKP', detail: 'MKP 0-52-34' }],
    claims: ['Describes itself as a manufacturer; trade name prosperousagro.'],
    contacts: ['Website: prosperousagro.com', 'No contact shown in the extract'],
    assessment: 'Self-described manufacturer with no published contact in the extract - unverified.',
    documentedIn: ['R1'],
  },
  {
    id: 'shifang-jinda',
    name: 'Shifang Jinda Chemicals Co., Ltd',
    country: 'China',
    location: 'Mazu Town, Shifang, Sichuan 618400',
    tier: 'china_factory',
    products: [
      { product: 'MAP' },
      { product: 'MKP' },
      { product: 'Other', detail: 'other phosphate products' },
    ],
    contacts: [
      'General phone: +86 838 850 2278 / +86 838 850 2276',
      'Fax: +86 838 850 2279',
      'Export contact: Yang Cong - +86 838 850 2696 / +86 139 0902 5083',
      'WhatsApp: +86 850 3918 / +86 187 8109 5885 (as printed)',
    ],
    assessment:
      'Direct factory-page contact is published and the company is suitable for requesting a factory quote. Verify which person is authorized to negotiate and confirm the bank account.',
    documentedIn: ['R2'],
  },
  {
    id: 'guizhou-zerophos',
    name: 'Guizhou Zerophos Chemical Co., Ltd',
    aliases: ['Zerophos'],
    country: 'China',
    location: 'Office address in Guiyang, Guizhou; factory address not stated',
    tier: 'china_supplier',
    products: [
      { product: 'MAP' },
      { product: 'MKP' },
      { product: 'Other', detail: 'phosphate products' },
    ],
    claims: ['Describes itself as working in phosphate processing; manufacturing capacity is not independently verified.'],
    contacts: [
      'Phone: +86 851 8485 1276',
      'Mobile / WhatsApp / WeChat: +86 137 7820 1936',
      'Fax: +86 400 8266 163',
    ],
    assessment:
      'Clear contact data, but the factory location and MAP/MKP line are unverified - do not treat it as a confirmed factory until checked.',
    documentedIn: ['R2'],
  },
  {
    id: 'chongqing-ansheng',
    name: 'Chongqing Ansheng Potash Co., Ltd.',
    aliases: ['ANSJ'],
    country: 'China',
    location: 'No.103-1, Qixin Avenue, Changshou Chemical Industrial Development Zone, Chongqing',
    tier: 'china_factory',
    products: [
      { product: 'MKP', detail: 'granular and powder MKP' },
      { product: 'MAP' },
      { product: 'Other', detail: 'other phosphate fertilizer products' },
    ],
    claims: ['Page mentions proximity to Guoyuan port in Chongqing.'],
    contacts: [
      'Phone: +86 189 7130 1317',
      'Additional published number: +1 250 507 0618',
      'Email: Gmail address (obfuscated in the source)',
    ],
    assessment:
      'A production site and MAP/MKP products are announced, but the email uses a Gmail domain instead of the company domain - verify the email and bank account before any payment.',
    documentedIn: ['R2'],
  },
  {
    id: 'sichuan-ruixiang',
    name: 'Sichuan Ruixiang Agricultural Science and Technology Development Co., Ltd.',
    aliases: ['Golden-Elephant Sincerity'],
    country: 'China',
    location: 'Factory address not shown on the page reviewed',
    tier: 'china_supplier',
    products: [
      { product: 'MKP', detail: 'MKP 0-52-34' },
      { product: 'MAP' },
    ],
    contacts: ['Phone / WhatsApp: +86 133 7835 5301', 'Email: 163.com address (local part obfuscated in the source)'],
    assessment:
      'The brand name "Golden-Elephant Sincerity" and the Chinese legal company name need verification. The factory must be in the name of the company that will issue the invoice - not treated as a factory directly.',
    documentedIn: ['R2'],
  },
  {
    id: 'hubei-xiangyun',
    name: 'Hubei Xiangyun (Group) Chemical Co., Ltd.',
    aliases: ['Hubei Xiangyun Chuanke'],
    country: 'China',
    location: 'Pantang, Wuxue, Huanggang, Hubei',
    tier: 'china_factory',
    products: [
      { product: 'MAP', detail: 'technical MAP' },
      { product: 'MKP' },
    ],
    contacts: ['No direct phone or email verified - the commercial listing requires contact via the platform'],
    assessment:
      'The company file describes a factory and phosphate products, but direct contact data is insufficient. Do not confuse it with Hubei Huaxiangda Trading Co., the group\'s trading/export arm.',
    documentedIn: ['R2'],
  },
  {
    id: 'wengfu-dazhou',
    name: 'Wengfu Dazhou Chemical Co., Ltd.',
    country: 'China',
    location: 'Chemical Industrial Park, Dazhou, Sichuan',
    tier: 'china_factory',
    products: [
      { product: 'MAP', detail: 'MAP 12-61-0' },
      { product: 'MKP', detail: 'MKP 0-52-34' },
      { product: 'Other', detail: 'other phosphates' },
    ],
    contacts: ['No direct phone or email verified - contact link is a Made-in-China file'],
    assessment:
      'The file describes a factory under the Wengfu group, but the published contact data is insufficient to prove the export representative\'s identity or the commercial office address.',
    documentedIn: ['R2'],
  },
  {
    id: 'yichang-jiangshan',
    name: 'Yichang Jiangshan Chemical Technology Co., Ltd.',
    country: 'China',
    location: 'Team 2, Fengxiangshu Village, Yaojiadian Town, Yidu, Yichang, Hubei',
    tier: 'china_factory',
    products: [
      { product: 'MAP' },
      { product: 'MKP' },
      { product: 'Other', detail: 'other chemical phosphates' },
    ],
    contacts: ['Contact person named: Ms. Anna', 'Direct phone/email not visible in the files reviewed'],
    assessment:
      'Classified in a commercial file as Manufacturer/Factory, but direct contact data was not published in the material available.',
    documentedIn: ['R2'],
  },
  {
    id: 'sjz-chenghui',
    name: 'SJZ Chenghui Chemical Co., Ltd.',
    country: 'China',
    location: 'No.368 Youyi North Avenue, Shijiazhuang, Hebei',
    tier: 'china_supplier',
    products: [
      { product: 'MKP' },
      { product: 'MAP', detail: 'also appears in the catalogue' },
    ],
    contacts: [
      'Contact: Ms. Susan Zhang',
      'Phone: +86 311 8771 3916',
      'Mobile: +86 139 3217 0695',
      'Fax: +86 311 8771 8185',
    ],
    assessment:
      'The file sometimes describes it as a factory/trader; the office address does not prove a production line.',
    documentedIn: ['R2'],
  },
  {
    id: 'risso-chemical',
    name: 'Risso Chemical',
    country: 'China',
    location: 'High-tech Development Zone, Tai\'an, Shandong (per product page)',
    tier: 'china_supplier',
    products: [{ product: 'MKP', detail: 'MKP 0-52-34 and other fertilizers' }],
    contacts: [
      'Phone: +86 538 507 6188',
      'WhatsApp: +86 195 0638 0519',
      'Email: risso-chem.com / 163.com addresses (local parts obfuscated in the source)',
    ],
    assessment: 'Supplier contact data exists, but the factory location is not confirmed - not counted as a confirmed factory.',
    documentedIn: ['R2'],
  },
  {
    id: 'jiangsu-khonor',
    name: 'Jiangsu Khonor Chemicals Co., Ltd.',
    country: 'China',
    location: 'Published address: Rm 1902, Easey Commercial Building, Wanchai, Hong Kong (company name suggests Jiangsu)',
    tier: 'china_supplier',
    products: [{ product: 'MKP', detail: 'agricultural, food and industrial grades per the site' }],
    contacts: ['Email: carlos@khonorchem.com', 'Phone: +86 198 5182 0538'],
    assessment: 'Supplier contact data exists, but a Hong Kong office address does not prove a factory in Jiangsu.',
    documentedIn: ['R2'],
  },
  {
    id: 'anhui-liwei',
    name: 'Anhui Liwei Chemical Co., Ltd.',
    country: 'China',
    location: 'Site address: Lingwu, Yinchuan, Ningxia (the name says Anhui)',
    tier: 'china_supplier',
    products: [{ product: 'MKP' }],
    contacts: [
      'Email: sales2@liwei-chem.com',
      'Phone: +86 153 8040 0285',
      'Another page shows +86 153 6500 6308 and a liwei-chem.com email',
    ],
    assessment:
      'The company name and the published site address contradict each other - needs written clarification and a factory licence before it is considered a factory.',
    documentedIn: ['R2'],
  },
  {
    id: 'hebei-jiatai',
    name: 'Hebei Jiatai Chemical Co.',
    country: 'China',
    location: 'Shijiazhuang',
    tier: 'china_supplier',
    products: [{ product: 'MAP', detail: 'MOQ 25 t, FOB Tianjin' }],
    contacts: ['No sufficient contact data in the extracts'],
    assessment: 'Name-only list entry from R1 - no product page, factory evidence or contact was documented.',
    documentedIn: ['R1'],
  },
  {
    id: 'yunnan-malong',
    name: 'Yunnan Malong SF Industry Co.',
    country: 'China',
    location: 'Kunming',
    tier: 'china_supplier',
    products: [{ product: 'MAP', detail: 'MOQ 25 t; capacity 300 t (as printed)' }],
    contacts: ['No sufficient contact data in the extracts'],
    assessment: 'Name-only list entry from R1 - no product page, factory evidence or contact was documented.',
    documentedIn: ['R1'],
  },
  {
    id: 'hangzhou-xiaoyong',
    name: 'Hangzhou Xiaoyong Biotechnology Co.',
    country: 'China',
    location: 'Hangzhou',
    tier: 'china_supplier',
    products: [{ product: 'MAP', detail: 'MOQ 3 t' }],
    contacts: ['No sufficient contact data in the extracts'],
    assessment: 'Name-only list entry from R1 - no product page, factory evidence or contact was documented.',
    documentedIn: ['R1'],
  },
  {
    id: 'reap-chemical',
    name: 'Reap Chemical Ltd',
    country: 'China',
    location: 'Weifang, Shandong',
    tier: 'china_supplier',
    products: [{ product: 'MAP', detail: 'MOQ 5 t' }],
    contacts: ['No sufficient contact data in the extracts'],
    assessment: 'Name-only list entry from R1 - no product page, factory evidence or contact was documented.',
    documentedIn: ['R1'],
  },
  {
    id: 'asia-pacific-fertichem',
    name: 'Asia-Pacific Fertichem Ltd',
    country: 'China',
    location: 'Kunming',
    tier: 'china_supplier',
    products: [{ product: 'MAP' }],
    contacts: ['No sufficient contact data in the extracts'],
    assessment: 'Name-only list entry from R1 - no product page, factory evidence or contact was documented.',
    documentedIn: ['R1'],
  },
  {
    id: 'xingtai-nanling',
    name: 'Xingtai Nanling Import & Export Co.',
    country: 'China',
    location: 'Xingtai',
    tier: 'china_supplier',
    products: [{ product: 'MAP', detail: 'capacity 20,000 t/year (as printed)' }],
    contacts: ['No sufficient contact data in the extracts'],
    assessment: 'Name-only list entry from R1 - no product page, factory evidence or contact was documented.',
    documentedIn: ['R1'],
  },
  {
    id: 'shandong-jiuchong',
    name: 'Shandong Jiuchong Chemical Co.',
    country: 'China',
    tier: 'china_supplier',
    products: [{ product: 'MAP', detail: 'granular MAP page dated 2021' }],
    contacts: ['No sufficient contact data in the extracts'],
    assessment: 'Old 2021 page - verify the company and product are still current.',
    documentedIn: ['R1'],
  },

  /* ----------------------- Outside China ----------------------- */
  {
    id: 'icl-rotem',
    name: 'ICL Rotem / Rotem Amfert Negev Ltd.',
    country: 'Israel',
    location: 'Rotem site, Negev; address per Panjiva: 1 Menachem Krawitzer St., Beersheba 84894',
    tier: 'global_producer',
    products: [{ product: 'MKP' }],
    claims: [
      'Operates an MKP plant at the Rotem site within a complex that includes sulphuric acid, phosphoric acid and granular fertilizer plants.',
      'A documented Panjiva shipment dated September 2025 went from Israel to Seattle under HTS 3105.40 (MAP) - not to Egypt.',
    ],
    contacts: [
      'Phone: +972-8-6504855',
      'Fax: +972-8-6572461',
      'Website: rotemamfert.co.il',
      'Email: contact@rotem-group.com (as shown on a 2018 ICL page)',
    ],
    assessment:
      'MKP production is confirmed by the industrial source; the documented shipment is not MKP and not to Egypt. Old contact data - confirm before use.',
    documentedIn: ['R1', 'R2'],
  },
  {
    id: 'icl-growing',
    name: 'ICL / ICL Growing Solutions',
    country: 'Israel',
    tier: 'global_producer',
    products: [{ product: 'MKP', detail: 'MKP 0-52-34 under the Nova PeaK name' }, { product: 'MAP', detail: 'older technical MAP references' }],
    contacts: ['Factory phone/email not verified in the available source', 'Consumer path on the page: Find a dealer'],
    assessment:
      'The official page confirms the MKP product, but the manufacturing location is not clearly shown. Older industry evidence is not enough to prove current production or grade availability.',
    documentedIn: ['R2'],
  },
  {
    id: 'ocp-group',
    name: 'OCP Group',
    country: 'Morocco',
    location: 'Mines at Khouribga and Gantour; processing at Jorf Lasfar',
    tier: 'global_producer',
    products: [
      { product: 'MAP' },
      { product: 'Other', detail: 'DAP, TSP and compound fertilizers per the supplier base reviewed' },
    ],
    claims: ['Largest phosphate producer; a market report estimates MAP output at about 1.9 million t (estimate only).'],
    contacts: ['No direct international sales phone/email verified in the sources reviewed - start from institutional channels or the contact form'],
    assessment:
      'Product mix comes from a secondary report compiled from 2024 data; confirm current availability of the specific product before requesting. Strong production source.',
    documentedIn: ['R1', 'R2'],
  },
  {
    id: 'phosagro',
    name: 'PhosAgro',
    aliases: ['Apatit (Khibiny)', 'Acron / North-Western Phosphorous Company'],
    country: 'Russia',
    tier: 'global_producer',
    products: [{ product: 'MAP' }, { product: 'Other', detail: 'NP/NP fertilizer examples (NP 18:46 and NP 12:52)' }],
    contacts: ['Phone shown to buyers inside Russia: 8 800 234-29-00 (not verified as an international export line)'],
    assessment:
      'The product is documented on the company site, but the factory linked to a specific MAP grade and the international export office are not verified. No MAP/MKP plant data was obtained from a specific factory.',
    documentedIn: ['R1', 'R2'],
  },
  {
    id: 'maaden',
    name: "Ma'aden",
    country: 'Saudi Arabia',
    location: "Phosphate operations include Wa'ad Al Shamal and Ras Al Khair (per company page)",
    tier: 'global_producer',
    products: [{ product: 'MAP' }, { product: 'Other', detail: 'DAP' }],
    claims: [
      "Wa'ad Al Shamal is 85% Ma'aden and 15% SABIC.",
      'A market report mentions about 3 million t/year DAP and MAP capacity (market report figure, not official).',
    ],
    contacts: ['No sales email or phone verified directly - the group website is not a specific factory sales channel'],
    assessment: 'Producer confirmed; the capacity figure is from a market report, not an official source.',
    documentedIn: ['R1', 'R2'],
  },
  {
    id: 'jpmc',
    name: 'Jordan Phosphate Mines Company',
    aliases: ['JPMC'],
    country: 'Jordan',
    tier: 'global_producer',
    products: [{ product: 'Other', detail: 'phosphate rock / phosphoric acid' }],
    contacts: ['No direct contact verified'],
    assessment:
      'Government-owned sole phosphate producer in Jordan, but no MAP or MKP production data was documented. Do not attribute raw-phosphate exports to a MAP/MKP factory.',
    documentedIn: ['R1', 'R2'],
  },
  {
    id: 'mosaic-nutrien',
    name: 'Mosaic · Nutrien',
    country: 'United States / Brazil',
    tier: 'global_producer',
    products: [{ product: 'Other', detail: 'phosphate and potash products' }],
    contacts: ['No direct contact verified'],
    assessment:
      'Among the largest phosphate producers in Brazil and North America, but not confirmed as MAP/MKP sources to Egypt.',
    documentedIn: ['R1'],
  },
  {
    id: 'haifa-group',
    name: 'Haifa Group / Haifa Chemicals',
    country: 'Israel',
    tier: 'global_producer',
    products: [{ product: 'MKP', detail: 'MKP 0-52-34' }, { product: 'MAP', detail: 'older industry evidence of MAP production' }],
    contacts: [
      'Middle East & Africa: +972 74 737 3724',
      'Africa email: Africa@haifa-group.com',
      'General email: info@haifa-group.com',
    ],
    assessment:
      'The official MKP page confirms the product. Regional contact data appeared in a published product/contact document - confirm it is still valid before sending. Older industrial evidence alone does not prove current production at a specific factory.',
    documentedIn: ['R2'],
  },
  {
    id: 'prayon',
    name: 'Prayon',
    country: 'Belgium',
    location: 'Puurs',
    tier: 'global_producer',
    products: [{ product: 'MKP', detail: 'Hortipray MKP 0-52-34' }, { product: 'MAP', detail: 'older references to water-soluble MAP' }],
    contacts: ['Website: prayon.com', 'Direct sales phone/email not verified in the material reviewed'],
    assessment:
      'Listed as a product per a secondary supplier list; the current operating status of the Puurs line and current grade availability were not verified.',
    documentedIn: ['R2'],
  },
  {
    id: 'foskor',
    name: 'Foskor',
    country: 'South Africa',
    tier: 'global_producer',
    products: [{ product: 'MAP' }, { product: 'Other', detail: 'phosphoric acid' }],
    contacts: ['Direct sales email/phone not verified'],
    assessment: 'Listed per a secondary supplier list; the current operating status of the MAP line was not verified.',
    documentedIn: ['R2'],
  },
  {
    id: 'lifosa-eurochem',
    name: 'Lifosa / EuroChem',
    country: 'Lithuania',
    tier: 'global_producer',
    products: [{ product: 'MAP' }, { product: 'Other', detail: 'DAP' }],
    contacts: ['Official company website can be used for inquiries; direct international sales phone/email not verified'],
    assessment:
      'Product appears in the supplier base, but current factory status and export capacity must be checked before including it in offers.',
    documentedIn: ['R2'],
  },

  /* ------------------- Historical / unverified ------------------- */
  {
    id: 'innophos',
    name: 'Innophos',
    country: 'Mexico',
    tier: 'historical_unverified',
    products: [{ product: 'MKP' }],
    contacts: ['No verified contact'],
    assessment:
      'An older industrial study mentions MKP production at the company in Mexico, but no recent confirmation of an active plant or current production-line address was found. Not counted as a confirmed active source before contacting the company and verifying the manufacturing country.',
    documentedIn: ['R2'],
  },
];

/** Additional names that appeared only in market reports - not qualified suppliers. */
export const MARKET_REPORT_WATCHLIST: string[] = [
  'Yichang Xinyangfeng Fertilizer Industry',
  'Hubei Yihua Fertilizer Industry',
  'Yunnan Hongxiang Chemical',
  'Yuntianhua (integrated phosphate, Yunnan)',
  'Wengfu group (integrated phosphate)',
  'Xingfa (integrated phosphate)',
  'Guizhou Phosphate (integrated phosphate, Guizhou/Hubei)',
];

export const WATCHLIST_NOTE =
  'These names appeared only in market reports or in the search-limited country rows. No recent factory page or valid contact data was documented for them, so they sit in a follow-up checklist - not in the qualified supplier list.';

export const COUNTRY_RANKING_NOTE =
  'A MAP market report ranks China, the United States, Morocco, Russia and Saudi Arabia (in that order), but it is a commercial report, not an official source - use it as an indicator only.';

export const UNVERIFIED_OTHER_COUNTRIES_NOTE =
  'For Spain, Germany, France, Italy, the Netherlands, Finland, Turkey and Chile, no specific factory with a product page or site could be verified in the reviewed sources. That does not prove there is no production there - it only means they are not counted as confirmed production origins. A company selling the product or registering an address there is not sufficient.';

export const JORDAN_INDIA_EXPORT_NOTE =
  'A secondary source shows 2024 exports from Jordan and India, but it is not enough to identify the exporting factory, fix the grade or link a shipment to a specific company. Raw-phosphate exports are not attributed to a MAP/MKP factory.';

/* ----------------------------------------------------------------------------
 * Product-stage and grade distinctions
 * -------------------------------------------------------------------------- */

export const GRADE_CONFUSION_ROWS: { product: string; gradesToSeparate: string }[] = [
  {
    product: 'Granular agricultural MAP',
    gradesToSeparate:
      'Grades such as 10-50-10 and 0-52-11 - a granular product for fertilization and blending, not an exact substitute for soluble MAP.',
  },
  {
    product: 'Soluble / technical MAP',
    gradesToSeparate: 'Usually 12-61-0, crystalline or powder; used in fertigation or as an input to fertilizer manufacturing.',
  },
  {
    product: 'MKP',
    gradesToSeparate:
      '0-52-34, potassium dihydrogen phosphate, CAS 7778-77-0; agricultural, technical and food grades exist.',
  },
  {
    product: 'Chemical MAP',
    gradesToSeparate:
      'CAS 7722-76-1, monoammonium phosphate, granular agricultural; specifications may differ from the soluble product.',
  },
];

export const GRADE_CONFUSION_NOTE =
  'Chinese pages list 12-61-0 while Haifa and ICL pages list 0-52-34 compositions. A quote request must include the grade, physical form and use - not just the product name.';

export const PRODUCT_STAGE_MAP: { stage: string; suppliers: string[]; note: string }[] = [
  {
    stage: 'Granular agricultural MAP',
    suppliers: ['OCP', "Ma'aden", 'PhosAgro', 'Foskor', 'Chinese factories such as E-Zhong and Wengfu Dazhou'],
    note: 'Do not treat 10-50-0 or 0-52-11 as MAP 12-61-0. Ask for granular analysis, size and moisture.',
  },
  {
    stage: 'Soluble MAP 12-61-0',
    suppliers: ['Shifang Hua Rong', 'Zerophos', 'Shifang Jinda', 'Hubei E-Zhong', 'Haifa / ICL / Prayon after confirming grade and current availability'],
    note: 'Ask for the solubility test, insoluble matter, acidity, chloride, sodium and heavy metals.',
  },
  {
    stage: 'Agricultural MKP 0-52-34',
    suppliers: ['ICL Nova PeaK', 'Haifa MKP', 'Prayon Hortipray', 'Chinese manufacturers such as Hua Rong, Ansheng and Jinda'],
    note: 'Separate agricultural from food/technical grade. Ask for the offered certificate, not a general company certificate.',
  },
];

export const PRODUCT_STAGE_CAVEAT =
  'Presence in the producer list does not mean stock is ready for export to Egypt or that every grade is available in 2026. Ask for written confirmation of manufacturing country, factory location and production date.';

/* ----------------------------------------------------------------------------
 * Contact priorities, shipping suitability and qualification
 * -------------------------------------------------------------------------- */

export const CONTACT_PRIORITIES: {
  tier: 1 | 2 | 3;
  title: string;
  companies: { name: string; note: string }[];
}[] = [
  {
    tier: 1,
    title: 'Direct Chinese factory offers - both products',
    companies: [
      { name: 'Shifang Hua Rong', note: 'Best initial target for MAP 12-61-0 and MKP 0-52-34: product information and contacts are published.' },
      { name: 'Shifang Jinda', note: 'Suitable for a factory quote and export details; export-department data is published.' },
      { name: 'Chongqing Ansheng', note: 'Announced production site, MAP/MKP products and contact data; verify the email (Gmail) and bank account.' },
      { name: 'Zerophos', note: 'Clear contact data; verify the actual factory and the MAP/MKP line before considering it.' },
      { name: 'Ruixiang', note: 'Contact possible for MAP/MKP, but match the legal name and licence; the factory must be under the company that issues the invoice.' },
    ],
  },
  {
    tier: 2,
    title: 'Granular industrial-scale MAP suppliers',
    companies: [
      { name: 'OCP', note: 'Candidate for granular MAP or industrial contracts; no direct sales channel verified.' },
      { name: "Ma'aden", note: 'Candidate; no direct sales channel verified, contact data is institutional.' },
      { name: 'PhosAgro', note: 'Candidate; only a Russian domestic buyer line was verified.' },
      { name: 'Foskor', note: 'Candidate; no direct sales contact verified.' },
    ],
  },
  {
    tier: 3,
    title: 'High-solubility grades',
    companies: [
      { name: 'Haifa Group', note: 'Regional Africa & Middle East contact published.' },
      { name: 'ICL', note: 'Product confirmed; use the dealer/distributor path.' },
      { name: 'Prayon', note: 'Suitable comparison option; confirm the grade and current availability.' },
    ],
  },
];

export const SHIPPING_SUITABILITY: string[] = [
  'Granular MAP is commercially suitable for large shipments, but no shipment record was found proving that any specific factory currently sends to Egypt on a full vessel. General material about shipping granular MAP by sea is not evidence of a specific supplier\'s shipping pattern.',
  'MAP 12-61-0 and MKP are offered in 25 kg bags and big bags on the Hua Rong page - a supplier offer, not proof of an actual shipment to Egypt.',
  'The Hua Rong page mentions loading ports/options (Chongqing, Qinzhou and Tianjin). Treat them as options announced on the product page and ask for the actual sea loading port and export terminal before pricing.',
  'The ANSJ page mentions proximity to Guoyuan port in Chongqing - that alone does not determine the loading port or the shipping route to Egypt.',
];

export const QUALIFICATION_QUESTIONS: string[] = [
  'Legal name of the factory and exporter, business licence or Chinese commercial registration number.',
  'Factory address and production line - not just the sales office address.',
  'Recent photos of the production unit and product warehouse, or a third-party audit if the quantity is large.',
  'COA, SDS, standard product specification, country of origin, and the factory name on the documents of the available lot.',
  'For MAP: form, solubility percentage, insoluble matter, moisture, chloride; confirm grade 10-50-0 / 11-52-0 / 12-61-0.',
  'For MKP: solubility, P2O5 52% and K2O 34% guarantee, chloride, sodium, heavy metals, and the agricultural vs food/technical distinction.',
  'Available packaging, net weight, liner type, storage instructions, and tonnes per container according to the actual packaging.',
  'Ready quantity and current monthly capacity - do not rely on the annual capacity on a marketing page.',
  'Specific Incoterm, actual loading port, production lead time, and pre-shipment inspection possibility.',
  'Legal bank account name - it must match the contracting company name, especially for suppliers using a free email or an office address that does not match the factory location.',
];

export const CUSTOMS_CLASSIFICATION_NOTE =
  'Some Chinese supplier pages use one classification by default for MAP and MKP. The final Egyptian classification depends on composition, grade, use and presentation - confirm it with the customs broker or the competent Egyptian authority before approving a CIF import offer.';

export const PRACTICAL_CONCLUSION =
  'Start parallel MAP/MKP quote requests with Hua Rong, Jinda and Ansheng, open a separate contact track for granular MAP with Haifa, OCP, Ma\'aden and PhosAgro, and request MKP grades from Prayon and ICL. But do not describe any of these companies as a current supplier to Egypt, or as a quantity supplier, without a shipment record that proves it.';

/* ----------------------------------------------------------------------------
 * Egypt link and next steps
 * -------------------------------------------------------------------------- */

export const SUPPLIER_LINKS_TO_EGYPT: string[] = [
  'No Chinese or Israeli MAP/MKP supplier in the reviewed sources was documented as selling to Egypt.',
  'Hanhao mentions Jordan - not Egypt.',
  'Lomon appears in shipments to the United States and India - not Egypt.',
  'Star Grace mentions Latin America and South Africa - not Egypt.',
  'Rotem / ICL appears in a shipment to the United States (MAP, HTS 3105.40) - not Egypt.',
  'Therefore this is only a potential supplier list: it cannot be said that these suppliers currently supply Egypt.',
];

export const SUPPLIER_NEXT_STEPS: string[] = [
  'A new research round is needed to complete contact data for OCP, PhosAgro, Ma\'aden, JPMC, Yuntianhua, Wengfu and Xingfa.',
  'Confirm industrial capacity and contact data for each additional Chinese factory producing MAP/MKP.',
  'Find any shipment record linking one of these suppliers to an Egyptian importer - that is the only evidence that turns a supplier into an actual AM Logistics opportunity.',
];

export const SUPPLIER_VERIFICATION_METHOD: string[] = [
  'Verify the legal name and unified company number in China\'s national system (gsxt.gov.cn commercial registry) before contacting.',
  'Filter shipping records (Volza, Panjiva or ImportGenius) by HS 2835.24 and 3105.40 with destination Egypt, then verify the Egyptian importer. This is the most important step to turn a "potential supplier" into a "supplier exporting to Egypt".',
  'Do not rely on B2B platform numbers: verify the email through the company\'s own domain, not go4World or ExportersIndia.',
  'Compare production capacity with COA and certificate of origin before adding a supplier to the pricing/matching list.',
];
