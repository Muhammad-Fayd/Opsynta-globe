/**
 * MAP / MKP Global Suppliers Database 2024-2026.
 *
 * Transcribed from the supplied workbook
 * MAP_MKP_Global_Suppliers_Database_2024-2026.xlsx (9 sheets, prepared
 * 23 December 2026). Curated, contact-verified supplier database built for
 * AM LOGISTICS to connect Egyptian fertilizer importers with factories.
 *
 * INTEGRITY NOTES:
 * - The Master Database is the superset: the "China MAP MKP Producers" and
 *   "Global Producers" sheets hold the same 45 companies (28 + 17) and are
 *   merged here, not repeated.
 * - The Product Matrix flags are merged into each company as productMatrix.
 * - The 126-link Source Register is merged into each company's evidenceLinks;
 *   the few general links that belong to no company are kept separately.
 * - "not found" in the workbook is stored as an absent field, never guessed.
 * - Contacts are published contact data; the workbook itself says to
 *   phone-verify before contracting.
 * - National trade values are UN Comtrade totals, not company shipments.
 */


export interface SupplierReadMeSection {
  section: string;
  english: string;
  arabic: string;
}

export interface MapMkpCompany {
  id: string;
  rank: number;
  name: string;
  localName?: string;
  country: string;
  cityRegion?: string;
  type?: string;
  productsGrades?: string;
  capacity?: string;
  website?: string;
  address?: string;
  phone?: string;
  email?: string;
  whatsappOther?: string;
  contactPerson?: string;
  exportMarkets?: string;
  classification: string;
  evidenceLinks: string[];
  notes?: string;
  /** Product Matrix flags for this company. */
  productMatrix: string[];
}

export interface EgyptMarketFitRow {
  rank: number;
  buyerAr: string;
  englishName: string;
  productsRegistered: string;
  origin: string;
  classification: string;
  date: string;
  supplierFit: string;
}

export interface PrioritySupplier {
  rank: number;
  company: string;
  location: string;
  classification: string;
  keyProducts: string;
  whyForEgypt: string;
  firstAction: string;
}

export interface EgyptTradeRow {
  year: number;
  hs: string;
  product: string;
  partner: string;
  valueUsd?: number;
  weightKg?: number;
}


export const SUPPLIER_DB_META = {
  "sourceFile": "MAP_MKP_Global_Suppliers_Database_2024-2026.xlsx",
  "prepared": "23 December 2026",
  "title": "MAP & MKP Global Suppliers Database",
  "subtitle": "قاعدة بيانات موردي MAP و MKP",
  "companyCount": 45,
  "chinaCompanies": 28,
  "globalCompanies": 17,
  "classCounts": {
    "A": 33,
    "B": 9,
    "C": 3
  },
  "sourceRegisterLinks": 126,
  "generalSourceLinks": 3,
  "tradeRows": 110
};

/** English + Arabic text exactly as the ReadMe sheet states it. */
export const SUPPLIER_DB_READ_ME: SupplierReadMeSection[] = [
  {
    "section": "PURPOSE / الغرض",
    "english": "A contact-verified global database of MAP and MKP producers and suppliers — with focus on China — built for AM LOGISTICS to connect Egyptian fertilizer importers with factories. Products covered: technical-grade water-soluble MAP 12-61-0, fertilizer-grade MAP (11-52-0/12-52-0), MKP 0-52-34, plus UP 17-44-0, DKP, APP and potassium nitrate where the same factories make them.",
    "arabic": "قاعدة بيانات عالمية موثقة جهات الاتصال لمنتجي وموردي فوسفات أحادي الأمونيوم MAP وفوسفات أحادي البوتاسيوم MKP — بتركيز على الصين — أُعدت لشركة AM LOGISTICS لربط المستوردين المصريين بالمصانع. التغطية: MAP التقني 12-61-0، MAP السمادي، MKP 0-52-34، إضافة إلى فوسفات اليوريا والفوسفات الثنائي والبولي فوسفات ونترات البوتاسيوم عند إنتاجها في نفس المصانع."
  },
  {
    "section": "HOW TO USE / طريقة الاستخدام",
    "english": "Master Database = every verified company. China sheet + Global sheet = full contact detail per factory. Product Matrix filters companies by product. Egypt Market Fit maps MOA-verified Egyptian buyers to the best-fit factories. Trade Data = UN Comtrade numbers. Priority Shortlist ranks the top-15 suppliers to approach first. Source Register holds every evidence link.",
    "arabic": "قاعدة البيانات الرئيسية تضم كل شركة موثقة. ورقتا الصين والعالم تعرضان تفاصيل الاتصال الكاملة لكل مصنع. مصفوفة المنتجات تفلتر حسب المنتج. توافق السوق المصري يربط المشترين المصريين الموثقين (سجلات وزارة الزراعة) بأفضل المصانع. بيانات التجارة من UN Comtrade. القائمة المختصرة ترتب أفضل 15 موردًا للبدء بهم. سجل المصادر يضم كل الروابط."
  },
  {
    "section": "CLASS A / التصنيف أ",
    "english": "Verified producer: official website, annual report, government filing, stock-exchange document or verified B2B store confirms production of MAP/MKP. Contacts usually direct (phone/email of the factory).",
    "arabic": "منتج موثق: الموقع الرسمي أو التقرير السنوي أو مستند حكومي أو متجر B2B موثق يؤكد إنتاج MAP/MKP. جهات الاتصال غالبًا مباشرة من المصنع."
  },
  {
    "section": "CLASS B / التصنيف ب",
    "english": "Strong secondary evidence (reputable directories, B2B platforms, trade press, market reports) confirms production; contacts may be dated or partial.",
    "arabic": "دليل ثانوي قوي (أدلة شركات، منصات B2B، صحافة متخصصة) يؤكد الإنتاج؛ جهات الاتصال قد تكون قديمة أو جزئية."
  },
  {
    "section": "CLASS C / التصنيف ج",
    "english": "Company exists and is reported to make the product, but no reliable contact data is public — needs field verification before use.",
    "arabic": "الشركة موجودة ومرصودة كمنتج، لكن لا توجد بيانات اتصال عامة موثوقة — تحتاج تحققًا ميدانيًا قبل الاستخدام."
  },
  {
    "section": "CONTACT DATA POLICY / سياسة بيانات الاتصال",
    "english": "No email, phone or address was invented. Every contact value was copied from a cited source page (official site, stock filings, verified B2B store, or established industry directory) whose URL appears in the Evidence Links column. 'not found' marks genuine gaps. Phone-verify before contracting.",
    "arabic": "لم يتم اختلاق أي بريد أو هاتف أو عنوان. كل قيمة اتصال منسوخة من مصدر موثق (موقع رسمي، إفصاحات بورصة، متجر B2B موثق، دليل صناعي معتمد) ورابطه موجود في عمود الأدلة. عبارة 'not found' تعني عدم التوفر علنًا. يُرجى التحقق هاتفيًا قبل التعاقد."
  },
  {
    "section": "KEY CAVEATS / تحذيرات مهمة",
    "english": "(1) Lifosa (Lithuania) suspended ALL production (Aug-Oct 2026) — verify restart first. (2) Nutrien closed its Redwater MAP plant. (3) The US imposes anti-dumping duties on Chinese MKP — MENA markets get more competitive pricing. (4) Turkey and India are NOT primary MAP/MKP producers (import-based markets; India has only small MKP blenders). (5) Egyptian customs classification of technical MAP/MKP is inconsistent across HS 3105.30 / 3105.60 / 2835.39 — see Trade Data. (6) Hunan province has no MAP/MKP producers (LFP conversion). Luzhou North Chemical verified as NOT producing MAP/MKP and was excluded.",
    "arabic": "(1) ليفوسا (ليتوانيا) أوقفت كل الإنتاج (أغسطس-أكتوبر 2026) — تحقق من استئناف التشغيل أولًا. (2) نوترين أغلقت مصنع Redwater للـ MAP. (3) تفرض الولايات المتحدة رسومًا مضادة للدعم على MKP الصيني — ما يجعل أسعار الشرق الأوسط أكثر تنافسية. (4) تركيا والهند ليستا منتجًا أساسيًا لـ MAP/MKP (أسواق مستوردة). (5) تصنيف جمارك مصر لـ MAP/MKP التقني غير متسق عبر أكواد HS — راجع بيانات التجارة. (6) لا يوجد منتجو MAP/MKP في مقاطعة هونان."
  },
  {
    "section": "THE EGYPT CONNECTION / الرابط المصري",
    "english": "The single most important finding: 'Quesna Monband MAP 12-61-0' and 'Quesna Monband MKP 0-52-34' are registered with the Egyptian Ministry of Agriculture (2023 records) — Monband (Hebei, China) is the factory behind an existing Egypt brand. Chongqing ANSJ also lists Egypt among its served markets. This proves direct China-to-Egypt factory supply chains already operate for both products.",
    "arabic": "أهم نتيجة: منتجا 'قويسنا مونباند MAP 12-61-0' و'قويسنا مونباند MKP 0-52-34' مسجلان بوزارة الزراعة المصرية (سجلات 2023) — شركة مونباند (خبي، الصين) هي المصنع خلف علامة مصرية قائمة. كما أن شركة تشونغتشينغ ANSJ تضع مصر ضمن أسواقها. هذا يثبت أن سلاسل توريد مباشرة من المصانع الصينية لمصر تعمل فعلًا للمنتجين."
  },
  {
    "section": "PREPARED / الإعداد",
    "english": "23 December 2026. Geographic scope: global (China-focused). Research languages: English, Chinese, Arabic, Russian. Sources: official websites & contact pages, SZSE/SSE/SEC filings, UN Comtrade public API, Egyptian Ministry of Agriculture registration records (agricultureegypt.com), B2B platforms (Alibaba, ECHEMI, ChemNet, Chemball, 3456.tv), LinkedIn, industry press.",
    "arabic": "23 ديسمبر 2026. النطاق الجغرافي: عالمي (تركيز على الصين). لغات البحث: الإنجليزية والصينية والعربية والروسية. المصادر: المواقع الرسمية وصفحات الاتصال، إفصاحات البورصات، UN Comtrade، سجلات لجنة المخصبات بوزارة الزراعة المصرية، منصات B2B، لينكدإن، والصحافة المتخصصة."
  }
];

/** Condensed highlights of the database (Arabic original kept verbatim). */
export const SUPPLIER_DB_HIGHLIGHTS: { en: string; ar: string }[] = [
  {
    "en": "Golden find: the two products 'Quesna Monband MAP 12-61-0' and 'MKP 0-52-34' registered with Egypt's Ministry of Agriculture are actually manufactured by Monband (Hebei) - a China-Egypt supply model that already works.",
    "ar": "الاكتشاف الذهبي: منتجا \"قويسنا مونباند MAP 12-61-0\" و\"MKP 0-52-34\" المسجلان بوزارة الزراعة المصرية مصنعهما الفعلي مونباند (خبي) — نموذج توريد صيني–مصري يعمل فعلًا"
  },
  {
    "en": "Largest global producer: Sichuan Lomon - 400,000 t/y industrial MAP and ~50% of China's MKP exports.",
    "ar": "أكبر منتج عالميًا: سيتشوان لومون — 400 ألف طن MAP صناعي سنويًا و~50% من صادرات الصين للـ MKP"
  },
  {
    "en": "Exporters with proven Egypt links: Monband, and Chongqing ANSJ (English WhatsApp + REACH).",
    "ar": "مصدّرون أثبتوا مصر: مونباند، وتشونغتشينغ ANSJ (واتساب إنجليزي + REACH)"
  },
  {
    "en": "Important warnings: Lifosa (Lithuania) suspended all production (2026), Nutrien closed its Redwater plant, and Turkey and India are not primary producers.",
    "ar": "تحذيرات مهمة: ليفوسا (ليتوانيا) أوقفت كل الإنتاج (2026)، ونوترين أغلقت مصنع Redwater، وتركيا والهند ليستا منتجًا أساسيًا"
  },
  {
    "en": "Sheets: Master database / China factories with full details / Global producers / Product matrix / Egypt market fit (8 documented buyers) / UN Comtrade trade data (China = 100% of Egypt's MAP imports in 2023 and 2025) / Top-15 supplier shortlist with contact steps / 126 evidence links.",
    "ar": "الأوراق: قاعدة رئيسية / مصانع الصين بتفاصيلها / المنتجون العالميون / مصفوفة المنتجات / توافق السوق المصري (8 مشترين موثقين) / بيانات التجارة من UN Comtrade (الصين 100% من واردات مصر للـ MAP في 2023 و2025) / قائمة أفضل 15 موردًا بخطوات الاتصال / سجل 126 رابط أدلة."
  }
];

export const MAP_MKP_COMPANIES: MapMkpCompany[] = [
  {
    "id": "sichuan-development-lomon-co-ltd",
    "rank": 1,
    "name": "Sichuan Development Lomon Co., Ltd. (ops: Sichuan Lomon Phosphorus Chemical / Lomon Dadi Agriculture)",
    "localName": "四川发展龙蟒股份有限公司（四川龙蟒磷化工／龙蟒大地农业）",
    "country": "China",
    "cityRegion": "Mianzhu, Deyang, Sichuan (listed HQ: Chengdu)",
    "type": "Producer",
    "productsGrades": "Industrial/technical-grade MAP 12-61-0 (fire-retardant & water-soluble grades); fertilizer powder MAP; MKP 0-52-34 (HG/T 4511-2013); NPK",
    "capacity": "Industrial MAP 400,000 t/y — claimed world #1, >30% domestic share; chairman interview: world's largest industrial-MAP & MKP base, MKP export #1 in China (≈50% of national MKP exports)",
    "website": "https://www.sdlomon.com",
    "address": "Xinshi Town Industrial Park, Mianzhu, Deyang, Sichuan (Lomon Dadi base)",
    "phone": "+86-838-6100000",
    "exportMarkets": "Industrial MAP & MKP exported globally (no country list published)",
    "classification": "A",
    "evidenceLinks": [
      "https://www.sdlomon.com/call/calldd/",
      "https://www.sdlomon.com/belong/belongdd/ddcp/ddlsy/613425527001157.html",
      "https://www.163.com/dy/article/LEMK70K60519B826.html",
      "https://www.scjjrb.cn/2022/09/15/99336510.html"
    ],
    "notes": "SZSE 002312, Sichuan SOE. The single most important technical-MAP/MKP supplier in China. No public sales email — ring-verify via switchboard.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP",
      "MKP 0-52-34"
    ]
  },
  {
    "id": "sichuan-hongda-co-ltd",
    "rank": 2,
    "name": "Sichuan Hongda Co., Ltd. (Shifang Phosphate-Chemical Branch)",
    "localName": "四川宏达股份有限公司（什邡磷化工分公司）",
    "country": "China",
    "cityRegion": "Shifang, Deyang, Sichuan",
    "type": "Producer",
    "productsGrades": "Industrial-grade MAP 170,000 t/y; fertilizer MAP 58% powder ('Yunding' brand); compound fertilizer 300kt/y",
    "capacity": "Phosphate salts 420,000 t/y total (incl. industrial MAP 170kt/y); compound fert 300kt/y (2025 annual report)",
    "website": "http://www.sichuanhongda.com",
    "address": "Jiuligeng Village, Shigu Town, Shifang, Deyang, Sichuan",
    "phone": "+86-838-8620489 (fax +86-838-8620536)",
    "email": "hongdacorp@sichuanhongda.com",
    "exportMarkets": "Domestic and overseas (brand page)",
    "classification": "A",
    "evidenceLinks": [
      "http://www.sichuanhongda.com/contact.aspx",
      "https://stockmc.xueqiu.com/202603/600331_20260324_8W84.pdf",
      "http://static.sse.com.cn/stock/disclosure/announcement/c/202505/600331_20250508_U2CR.pdf"
    ],
    "notes": "SSE 600331, controlled by Sichuan Shudao Group (SOE). Red flag: 2025 net profit fell sharply; phosphate capacity relatively small vs zinc smelting.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP"
    ]
  },
  {
    "id": "guizhou-chanhen-chemical-corporation",
    "rank": 3,
    "name": "Guizhou Chanhen Chemical Corporation",
    "localName": "贵州川恒化工股份有限公司",
    "country": "China",
    "cityRegion": "HQ Chengdu, Sichuan; main plants Fuquan, Guizhou",
    "type": "Producer",
    "productsGrades": "Technical MAP (fire-fighting/industrial grade — core product); MKP listed in fine-phosphates portfolio (bond filings); feed DCP; phosphoric acid; iron phosphate",
    "capacity": "Group: 2.5 Mt/y phosphate rock; MAP/MKP tonnage not disclosed",
    "website": "http://www.chanhen.com",
    "address": "Bldg 55, No.58 Huasheng Road, Chengdu (office); Longchang Town, Fuquan, Guizhou (plant)",
    "phone": "+86-28-83255313 (Chengdu); +86-854-2441118 (Fuquan)",
    "email": "chanhen@chanhen.com; chgf@chanhen.com",
    "contactPerson": "Li Jian 李建 (Board Secretary, per Qianzhan profile)",
    "classification": "A",
    "evidenceLinks": [
      "http://www.chanhen.com/contact.aspx?t=63",
      "https://disc.static.szse.cn/download/disc/disk03/finalpage/2023-05-25/d69ad453-bc5b-41f2-a14f-30d273384f87.PDF",
      "https://money.finance.sina.com.cn/corp/view/vCB_AllBulletinDetail.php?stockid=002895&id=3632243"
    ],
    "notes": "SZSE 002895. Despite 'Sichuan Chuanheng' history, technical MAP/MKP production sits in Fuquan, GUIZHOU; the Shifang base only makes feed DCP.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "MKP 0-52-34"
    ]
  },
  {
    "id": "sichuan-shifang-jinda-chemical-co-ltd",
    "rank": 4,
    "name": "Sichuan Shifang Jinda Chemical Co., Ltd.",
    "localName": "四川省什邡金大化工有限公司",
    "country": "China",
    "cityRegion": "Mazu Town, Shifang, Deyang, Sichuan",
    "type": "Producer + own export department",
    "productsGrades": "Technical MAP (industrial); MKP 20,000 t/y; DKP; urea phosphate (UP); DAP; MSP/DSP/TSP; industrial phosphoric acid",
    "capacity": "H3PO4 50,000 t/y; MAP 30,000 t/y; DAP 5,000 t/y; MKP 20,000 t/y; TSP 8,000 t/y (ChemNet store)",
    "website": "http://www.cn-jdchem.com",
    "address": "Mazu Town, Shifang, Sichuan",
    "phone": "+86-838-8502278 / 8502276; export dept +86-838-8502696; GM mobile +86-139-0902-5083 (fax 8502279/8502699)",
    "email": "jinda@cn-jdchem.com; export: xm@cn-jdchem.com; ariel@cn-jdchem.com; 361679523@qq.com",
    "contactPerson": "Yang Wensheng 杨文生 (Chairman/GM); Yang Cong 杨聪 (Export GM); Yang Yu 杨宇 (Export office mgr); Xue Ming 薛铭 (Imp&Exp mgr, +86-131-9888-9919)",
    "exportMarkets": "Dedicated export department (markets not listed)",
    "classification": "A",
    "evidenceLinks": [
      "http://www.cn-jdchem.com/contact_en.html",
      "http://www.cn-jdchem.com/contact.html",
      "https://baowk1130.cn.chemnet.com"
    ],
    "notes": "Founded 1996; ~65 staff; classic Shifang fine-phosphate maker covering ALL target products (technical MAP + MKP + UP + DKP). English-speaking export staff named on site.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP",
      "MKP 0-52-34",
      "UP 17-44-0",
      "DKP"
    ]
  },
  {
    "id": "shifang-huarong-chemical-co-ltd",
    "rank": 5,
    "name": "Shifang Huarong Chemical Co., Ltd.",
    "localName": "什邡市华蓉化工有限公司",
    "country": "China",
    "cityRegion": "Shifang Economic Development Zone (North Zone), Deyang, Sichuan",
    "type": "Producer + own export rights",
    "productsGrades": "MKP 0-52-34 (EU-REACH registered, HG/T 2321-2016); technical MAP; DAP; urea phosphate (UP); potassium nitrate; macro-element WS NPK; phosphoric acid",
    "capacity": "Total >100,000 t/y; 5 production lines; 30,000 m2 site",
    "website": "https://www.schuarong.com",
    "address": "North Zone, Shifang Economic Development Zone, Sichuan",
    "phone": "+86-838-8521858 (fax +86-838-8520082)",
    "email": "sales@schuarong.com; sales01@schuarong.com; sales04@schuarong.com",
    "contactPerson": "Vivian Chang 张丽华 (Foreign-Trade Director, +86-181-4251-0291 mobile/WeChat); Qiana Yin 尹秋竹 (Export Manager, +86-159-8493-1669)",
    "exportMarkets": "EU (REACH registration); export dept serves overseas buyers",
    "classification": "A",
    "evidenceLinks": [
      "https://www.schuarong.com/list/59019",
      "https://www.schuarong.com"
    ],
    "notes": "Founded 2001. One-stop technical MAP + MKP + UP + KN with named English-speaking export staff — strong fit for AM LOGISTICS.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "MKP 0-52-34",
      "UP 17-44-0",
      "K-Nitrate"
    ]
  },
  {
    "id": "shifang-anda-chemicals-co-ltd",
    "rank": 6,
    "name": "Shifang Anda Chemicals Co., Ltd. (parent: Sichuan Anda Nongsen Technology)",
    "localName": "什邡安达化工有限公司／四川安达农森科技股份有限公司",
    "country": "China",
    "cityRegion": "Hexing Village, Nanquan Town, Shifang, Sichuan",
    "type": "Producer + export arm (Anda Liyuan Trading)",
    "productsGrades": "Technical MAP 12-61-0 (99%, thermal-process); MKP; DKP; urea phosphate (UP); ammonium polyphosphate (APP); potassium nitrate; NOP; MCP; STPP; WS NPK lines",
    "website": "https://www.anda-chem.com",
    "address": "Factory: Hexing Village, Nanquan Town, Shifang; office: Vientiane International City, Shifang",
    "phone": "+86-838-8462887 (fax +86-838-8462555)",
    "email": "sales@anda-chem.com",
    "contactPerson": "LinkedIn (2023): Sun Dong, Export Manager",
    "exportMarkets": "South-East Asia and wider WS-fertilizer exports; Facebook posts show UP/MAP availability",
    "classification": "A",
    "evidenceLinks": [
      "https://www.anda-chem.com/home/contact/index/id/5.html",
      "https://www.qinrex.cn/com/yyy53726/introduce",
      "https://www.alibaba.com/product-detail/ANDA-Brand-Monoammonium-Phosphate-MAP-12_11000036637920.html",
      "https://pdf.dfcfw.com/pdf/H2_AN202403291629063047_1.pdf"
    ],
    "notes": "Founded 2002; BSE IPO applicant. Subsidiary Guizhou Julisheng (贵州聚力生) started KOH + MKP production 2025-26, exporting to 19 countries — additional MKP volume source.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "MKP 0-52-34",
      "UP 17-44-0",
      "APP",
      "DKP",
      "K-Nitrate"
    ]
  },
  {
    "id": "sichuan-shifang-dingli-phosphorus-chemical-co-lt",
    "rank": 7,
    "name": "Sichuan Shifang Dingli Phosphorus Chemical Co., Ltd.",
    "localName": "四川什邡鼎立磷化工有限公司",
    "country": "China",
    "cityRegion": "Shifang Economic Development Zone (North Zone), Sichuan",
    "type": "Producer + own import/export rights",
    "productsGrades": "MAP (technical + fertilizer grades); DAP; MKP; phosphoric acid; fine phosphate salts",
    "website": "http://www.dlpchem.com",
    "address": "No.20 Chaoyang Avenue, North Zone, Shifang EDZ, Sichuan",
    "phone": "+86-838-8520661",
    "email": "sales@dlpchem.com; Luo Bin LB008246@163.com",
    "contactPerson": "Luo Bin 罗斌 (mobile +86-137-0091-0008); Wei Yinju 魏银菊",
    "exportMarkets": ">99% of output exported to 30+ countries (ECHEMI store)",
    "classification": "A",
    "evidenceLinks": [
      "http://www.dlpchem.com/CONTACT.html",
      "https://www.echemi.com/shop-us20180832100001151/index.html",
      "http://dlpchem.cn.chemnet.com"
    ],
    "notes": "Founded 2001, private. Classic Shifang exporter of technical MAP/MKP with direct mobile contacts.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP",
      "MKP 0-52-34"
    ]
  },
  {
    "id": "sichuan-bluesword-chemical",
    "rank": 8,
    "name": "Sichuan Bluesword Chemical (Group) Co., Ltd.",
    "localName": "四川蓝剑化工（集团）有限责任公司",
    "country": "China",
    "cityRegion": "Shuangsheng Town, Shifang, Sichuan (factory); Chengdu (sales office)",
    "type": "Producer + group trading arms (Bluesword Imp&Exp / Intl Trade)",
    "productsGrades": "Technical MAP & DAP; MKP 70,000 t/y + food-grade MKP 10,000 t/y; food-grade MAP 30,000 t/y; urea phosphate 40,000 t/y; STPP 50kt; SHMP 25kt; fully water-soluble NPK",
    "capacity": "Industrial MAP/DAP 100,000 t/y; MKP 70,000 t/y; UP 40,000 t/y (group profile)",
    "website": "http://www.scbsc.com",
    "address": "Factory: Yongning Village, Shuangsheng Town, Shifang; office: Chengdu",
    "phone": "+86-28-87825520 / +86-28-87826741 (fax +86-28-87825526 / 87826503)",
    "email": "bschem@scbsc.com",
    "contactPerson": "Duan Xiaofang 段晓芳 (business manager, per 21food profile)",
    "exportMarkets": ">90% of output exported (supplierlist page); ~60% exported (21food profile)",
    "classification": "A",
    "evidenceLinks": [
      "http://www.scbsc.com/cn/contact.aspx?BaseInfoCateId=149&CateId=149",
      "https://www.21food.cn/company/show-SCBSCHEM.html"
    ],
    "notes": "Founded 2002, ex-SOE (Chuanxi Phosphorus Chemical). China's largest fully water-soluble fertilizer producer claim; JV with Wengfu in Dazhou (ammonium/potassium phosphates, UP).",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "MKP 0-52-34",
      "UP 17-44-0",
      "DKP",
      "Food grade"
    ]
  },
  {
    "id": "sichuan-shifang-chuanhong-phosphorus-chemical-co",
    "rank": 9,
    "name": "Sichuan Shifang Chuanhong Phosphorus Chemical Co., Ltd.",
    "localName": "四川什邡市川鸿磷化工有限公司",
    "country": "China",
    "cityRegion": "Shuangsheng Chemical Zone, Shifang, Sichuan (Deyang sales office)",
    "type": "Producer",
    "productsGrades": "MAP; DAP; MKP; DKP; MSP; DSP (industrial fine phosphates — grades not specified)",
    "website": "none found (B2B storefronts only)",
    "address": "Shuangsheng Chemical Zone, Shifang, Sichuan",
    "phone": "+86-838-8261776 (fax +86-838-8266179); Gu Jian +86-138-8109-5919; Deyang office +86-838-2569073",
    "email": "chyychem@163.com",
    "contactPerson": "Gu Jian 顾建 (factory contact); Xu Wenwen 徐雯雯 (Deyang office)",
    "classification": "B",
    "evidenceLinks": [
      "http://m.chinajnhb.com/gujianchem/contact.html",
      "https://www.chem234.com/index.php?homepage=gujianchem&file=contact",
      "https://show.guidechem.com/xuwenwen42/contact249963.html"
    ],
    "notes": "Long-standing Shifang fine-phosphate maker; B2B contact pages dated 2015-2020 — re-verify by phone before use.",
    "productMatrix": [
      "Fertilizer MAP",
      "MKP 0-52-34",
      "DKP"
    ]
  },
  {
    "id": "shifang-yuda-chemicals-co-ltd",
    "rank": 10,
    "name": "Shifang Yuda Chemicals Co., Ltd.",
    "localName": "什邡市宇达化工有限公司",
    "country": "China",
    "cityRegion": "Shifang, Sichuan",
    "type": "Producer",
    "productsGrades": "MKP 0-52-34 ('Shuyu' brand); DKP 0-30-40; MAP 11-44-0 (technical/food); DAP; NOP potassium nitrate 13.5-0-46; SOP",
    "capacity": "MAP + DAP 15,000 t/y (Chemball store)",
    "website": "none found (Chemball verified store)",
    "classification": "B",
    "evidenceLinks": [
      "https://m.chemball.com/factory/ymbemr",
      "http://ydhg.3456.tv"
    ],
    "notes": "Founded 2015; sells all three key water-soluble P products. No published contacts — reachable via Chemball/3456.tv inquiry.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "MKP 0-52-34",
      "DKP",
      "K-Nitrate"
    ]
  },
  {
    "id": "chongqing-ansheng-potassium-industry-co-ltd",
    "rank": 11,
    "name": "Chongqing Ansheng Potassium Industry Co., Ltd. (ANSJ)",
    "localName": "重庆安盛钾业有限公司",
    "country": "China",
    "cityRegion": "Changshou Chemical Industrial Zone, Chongqing (~30 km from Guoyuan Port)",
    "type": "Producer",
    "productsGrades": "Industrial MKP 0-52-34 (crystal & powder; SGS-tested 99.8% KH2PO4, P2O5 52.0, K2O 34.21); MAP; DAP; urea phosphate; potassium nitrate; CAN; organic fertilizers",
    "website": "https://cqansj.com",
    "address": "No.103-1 Qixin Avenue, Changshou Chemical Industrial Development Zone, Chongqing",
    "phone": "+86-189-7130-1317 (mobile/WhatsApp); +1-250-507-0618 (US line)",
    "email": "michaelzzj98@gmail.com; q462621308@gmail.com",
    "whatsappOther": "+86-189-7130-1317 (WhatsApp)",
    "contactPerson": "Michael (export contact)",
    "exportMarkets": "EGYPT, Jordan, Saudi Arabia, Turkey, Poland, Romania, Italy, Mexico, Guatemala, Colombia, Brazil, Ecuador, Korea, Vietnam, Indonesia, India, Thailand, South Africa",
    "classification": "A",
    "evidenceLinks": [
      "https://cqansj.com/pages/about-us",
      "https://cqansj.com/pages/contact-us",
      "https://www.tianyancha.com/company/3050469068"
    ],
    "notes": "Founded 2017. MKP-focused with REACH and WhatsApp English contact; EGYPT already on its destination list. Gmail-based contacts — verify factory directly before contracting.",
    "productMatrix": [
      "MKP 0-52-34",
      "UP 17-44-0",
      "K-Nitrate"
    ]
  },
  {
    "id": "hubei-xingfa-chemicals-group-co-ltd",
    "rank": 12,
    "name": "Hubei Xingfa Chemicals Group Co., Ltd.",
    "localName": "湖北兴发化工集团股份有限公司",
    "country": "China",
    "cityRegion": "Yichang, Hubei (MAP/DAP via subsidiary Yidu Xingfa)",
    "type": "Producer",
    "productsGrades": "Fertilizer MAP + DAP 1,000,000 t/y (Yidu Xingfa); NPK 680kt/y; purified wet phosphoric acid 150kt/y; fine phosphates. MKP historically sold via TRADING only — not an MKP producer",
    "capacity": "MAP/DAP 1,000 kt/y; NPK 680 kt/y; H2SO4 2,000 kt/y",
    "website": "https://www.xingfagroup.com",
    "address": "Xingfa Tower, 188-9 Yanjiang Avenue, Wujiagang, Yichang, Hubei",
    "phone": "+86-717-6760939 / +86-717-6760850",
    "email": "dmb@xingfagroup.com",
    "exportMarkets": "Global fertilizer exports (annual report)",
    "classification": "A",
    "evidenceLinks": [
      "https://static.cninfo.com.cn/finalpage/2025-08-26/1224573610.PDF",
      "https://www.xingfagroup.com/index.php/Investor",
      "http://static.cninfo.com.cn/finalpage/2017-03-09/1203142407.PDF"
    ],
    "notes": "SSE 600141; one of China's largest phosphate groups (~395 Mt rock reserves). Use for fertilizer-grade MAP at scale — NOT for MKP factory price.",
    "productMatrix": [
      "Fertilizer MAP"
    ]
  },
  {
    "id": "hubei-yihua-chemical-industry-co-ltd",
    "rank": 13,
    "name": "Hubei Yihua Chemical Industry Co., Ltd.",
    "localName": "湖北宜化化工股份有限公司",
    "country": "China",
    "cityRegion": "Yichang, Hubei",
    "type": "Producer",
    "productsGrades": "Fertilizer MAP (powder, 11-52-0 class); urea 216kt/y; PVC; NEW 50,000 t/y MKP plant at subsidiary Hubei Yihua Fine Phosphorus Tech (Yaojiagang park) — construction awarded Sept 2025",
    "capacity": "Phosphate fertilisers 1.65 Mt/y (DAP 126kt at Yichang); MKP 50kt/y project in build-out 2025-26",
    "website": "https://www.hbyihua.cn",
    "address": "No.399 Xiaoting Avenue, Yichang, Hubei (listed co.); 52 Yanjiang Avenue, Xiling (group HQ)",
    "phone": "+86-717-8868198",
    "email": "hr@hbyihua.cn (published; no sales email found)",
    "exportMarkets": "Group exports fertilizers globally (DAP exports 576kt in 2024)",
    "classification": "A",
    "evidenceLinks": [
      "https://vip.stock.finance.sina.com.cn/corp/view/vCB_AllBulletinDetail.php?CompanyCode=10000694&gather=1&id=11943213",
      "https://ggzy.sc.yichang.gov.cn/jyxx/003001/003001008/20250930/9d28edc2-996d-422c-b92a-6b609d2d85fe.html",
      "https://stock.quote.stockstar.com/corp_000422.shtml"
    ],
    "notes": "SZSE 000422, Yichang SOE. MKP not yet on sale — track the 50kt/y line start-up (2026); will become one of China's largest single MKP lines. High debt load flagged 2026.",
    "productMatrix": [
      "Fertilizer MAP",
      "MKP 0-52-34"
    ]
  },
  {
    "id": "xinyangfeng-agricultural-technology-co-ltd",
    "rank": 14,
    "name": "Xinyangfeng Agricultural Technology Co., Ltd.",
    "localName": "新洋丰农业科技股份有限公司",
    "country": "China",
    "cityRegion": "Jingmen, Hubei (bases: Jingmen, Yichang, Zhongxiang, Leibo/Sichuan)",
    "type": "Producer",
    "productsGrades": "Fertilizer MAP (powder/granular, 11-52-0 class); INDUSTRIAL-grade MAP 150,000 t/y (incl. 50kt line at subsidiary Xinyangfeng Zhonglin, started 2016); compound fertilizers",
    "capacity": "MAP 1,850,000 t/y total incl. industrial MAP 150kt/y — top-3 in China",
    "website": "https://www.yonfer.com",
    "address": "F/7 Yuelianghu North Road, Jingmen, Hubei",
    "phone": "+86-400-8844-088 / +86-400-8844-099 (marketing hotline)",
    "email": "000902@yonfer.com",
    "exportMarkets": "Industrial MAP exported to Turkey (3 batches, 1,400 t); broader exports via group",
    "classification": "A",
    "evidenceLinks": [
      "https://yonfer.com/news/article/7474",
      "https://yonfer.com/news/article/20464",
      "https://www.yonfer.com/contact"
    ],
    "notes": "SZSE 000902. One of the few groups publicly confirmed exporting INDUSTRIAL MAP from Hubei (Turkey route) — candidate for technical MAP at scale.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP"
    ]
  },
  {
    "id": "hubei-xiangyun",
    "rank": 15,
    "name": "Hubei Xiangyun (Group) Chemical Co., Ltd.",
    "localName": "湖北祥云（集团）化工股份有限公司",
    "country": "China",
    "cityRegion": "Pantang, Tianzhen, Wuxue City, Huanggang, Hubei",
    "type": "Producer",
    "productsGrades": "Fertilizer MAP; INDUSTRIAL MAP (工业磷酸二氢铵); DAP; SSP; compound/BB fertilizers",
    "capacity": "Top-2 China MAP producer (~11.5% market share per Zhuochuang)",
    "website": "https://www.harvin.cn",
    "address": "Pantang, Tianzhen, Wuxue, Huanggang, Hubei 435400",
    "phone": "+86-713-6542450; +86-400-888-0696; fax +86-713-6542455",
    "email": "zhayh@hbxiangyun.com",
    "exportMarkets": "Named in 2025 ranking of top Chinese MAP exporters (with Yuntianhua, Stanley, Sierte)",
    "classification": "A",
    "evidenceLinks": [
      "http://file.finance.sina.com.cn/211.154.219.97:9494/MRGG/SBGG/2023/2023-8/2023-08-30/9495407.PDF",
      "https://static.sse.com.cn/stock/disclosure/announcement/c/202303/001655_20230303_6DMW.pdf",
      "https://www.harvin.cn/news/918.html"
    ],
    "notes": "NEEQ 834607, Shanghai main-board IPO track. Major fertilizer-MAP exporter; has industrial-MAP line.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP"
    ]
  },
  {
    "id": "hubei-ezhong-ecological-engineering-co-ltd",
    "rank": 16,
    "name": "Hubei Ezhong Ecological Engineering Co., Ltd.",
    "localName": "湖北鄂中生态工程股份有限公司",
    "country": "China",
    "cityRegion": "Zhongxiang, Jingmen, Hubei; Yidu (Yichang) MAP base + Henan Minquan + Guangxi Laibin",
    "type": "Producer",
    "productsGrades": "High-concentration phosphate compound fertilizers; fertilizer MAP; INDUSTRIAL-grade MAP with direct export",
    "website": "http://www.hubeiezhong.com",
    "address": "Ezhong Phosphate Industrial Park, Linkuang Town, Zhongxiang, Hubei 431913; Yidu base: 82 Binjiang Ave, Zhicheng",
    "phone": "+86-724-6903988; sales +86-724-6901135; Yidu +86-717-4668868",
    "email": "service@hubeiezhong.com; hubeiezhong@163.com",
    "exportMarkets": "Industrial MAP direct export; customers mainly international fertilizer traders (IPO prospectus)",
    "classification": "A",
    "evidenceLinks": [
      "http://www.hubeiezhong.com/guan-yu-e-zhong/lian-xi-fang-shi",
      "http://qxb-pdf-osscache.qixin.com/AnBaseinfo/473f58049382e4a821ac6466ecb68f0b.pdf"
    ],
    "notes": "Founded 2002, IPO applicant. Yidu (Yangtze river port) MAP base gives direct-export logistics.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP"
    ]
  },
  {
    "id": "hubei-liuguo-chemical-co-ltd",
    "rank": 17,
    "name": "Hubei Liuguo Chemical Co., Ltd. (parent: Anhui Liuguo Chemical, SSE 600470)",
    "localName": "湖北六国化工股份有限公司（母公司：安徽六国化工）",
    "country": "China",
    "cityRegion": "Dangyang, Yichang, Hubei",
    "type": "Producer",
    "productsGrades": "Industrial-grade MAP 50,000 t/y design (chemical-precipitation, commissioned 2014); fertilizer MAP/DAP; fine phosphates",
    "capacity": "Industrial MAP 50 kt/y design",
    "website": "https://www.liuguo.com (parent site)",
    "address": "Yanwumiao Village, Yuquan Sub-district, Dangyang, Yichang, Hubei",
    "phone": "+86-717-3251251",
    "classification": "B",
    "evidenceLinks": [
      "http://xinpi.zqrb.cn/pdf/SH/600470/2025/0808/10d16433aefa67c3f5c7317b1607f7d9.pdf",
      "https://www.liuguo.com/chengyuanqiye/2.html",
      "https://www.91wllm.cn/companydetail/view/id/349617"
    ],
    "notes": "Founded 2004 (ex-Yichang Xinguan Chemical); shareholders Anhui Liuguo + Yichang Baoshishan Mining. Phone from recruitment listing — verify commercial switchboard.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP"
    ]
  },
  {
    "id": "hubei-woyu-chemical-co-ltd",
    "rank": 18,
    "name": "Hubei Woyu Chemical Co., Ltd.",
    "localName": "湖北沃裕化工有限公司",
    "country": "China",
    "cityRegion": "Wangji Industrial Park, Huji Town, Zhongxiang, Hubei",
    "type": "Producer",
    "productsGrades": "MAP (fertilizer grade — registered business scope); SSP; compound/organic fertilizers",
    "website": "none found",
    "address": "Wangji Industrial Park, Huji Town, Zhongxiang, Hubei",
    "classification": "C",
    "evidenceLinks": [
      "https://m.tianyancha.com/company/636188398",
      "https://hjhgyq.com/files/2f6424a4e7c256413.pdf"
    ],
    "notes": "Part of Zhongxiang/Huji phosphate cluster. Needs direct verification — no public commercial contact.",
    "productMatrix": [
      "Fertilizer MAP"
    ]
  },
  {
    "id": "shifang-kanglong-chemical-co-ltd",
    "rank": 19,
    "name": "Shifang Kanglong Chemical Co., Ltd.",
    "localName": "什邡市康龙化工有限责任公司",
    "country": "China",
    "cityRegion": "Shifang, Sichuan",
    "type": "Producer",
    "productsGrades": "MKP; phosphoric acid; DSP; industrial/agro/custom phosphate salts",
    "capacity": "80,000 t/y total phosphates (QCC profile)",
    "website": "none found",
    "classification": "C",
    "evidenceLinks": [
      "https://m.qcc.com/firm/fa8affed6dc4c8db873ce2ebdefca2d1.html"
    ],
    "notes": "Registry-confirmed MKP producer; no public contacts — needs field verification.",
    "productMatrix": [
      "MKP 0-52-34"
    ]
  },
  {
    "id": "sichuan-linxinjuli-chemical-co-ltd",
    "rank": 20,
    "name": "Sichuan Linxinjuli Chemical Co., Ltd. (LXJLChem)",
    "localName": "四川磷心聚力化工有限公司",
    "country": "China",
    "cityRegion": "Shifang, Sichuan (Shuangsheng Chemical Park)",
    "type": "Producer",
    "productsGrades": "Technical MAP 12-61-0, 99% min, thermal-process (HG/T 4133-2010); fine phosphates; WS NPK",
    "website": "none found (B2B store: weichanghua.cn.b2b168.com)",
    "address": "Shuangsheng Chemical Park, Shifang, Deyang, Sichuan",
    "phone": "+86-838-8237217 (also fax); mobile +86-138-8109-4531",
    "email": "via B2B store inquiry (not published)",
    "contactPerson": "Wei Changhua 韦昌华 (Manager)",
    "classification": "B",
    "evidenceLinks": [
      "https://mip.b2b168.com/wvs39021609.html",
      "http://lxjl.3456.tv"
    ],
    "notes": "Est. 1998; 'Linxinjuli' brand thermal-process MAP 12-61-0 99% (P2O5 >=61%, N >=12%, moisture <=0.2%). Direct phone/mobile on B2B listing.",
    "productMatrix": [
      "TG-MAP 12-61-0"
    ]
  },
  {
    "id": "shifang-feiruisi-chemical-co-ltd",
    "rank": 21,
    "name": "Shifang Feiruisi Chemical Co., Ltd.",
    "localName": "什邡菲瑞斯化工有限责任公司",
    "country": "China",
    "cityRegion": "Shifang, Sichuan",
    "type": "Producer",
    "productsGrades": "Technical MAP 12-61-0; industrial phosphates; fully water-soluble NPK",
    "website": "none found (3456.tv store)",
    "classification": "C",
    "evidenceLinks": [
      "https://m.3456.tv/business/feiruisihg/pro/1053337.html",
      "http://m.3456.tv/business/feiruisihg"
    ],
    "notes": "12-61-0 technical MAP confirmed on product listing, but zero public contact data — verify via Shifang registry or CAC exhibition.",
    "productMatrix": [
      "TG-MAP 12-61-0"
    ]
  },
  {
    "id": "guizhou-phosphate",
    "rank": 22,
    "name": "Guizhou Phosphate (Linhua) Group Co., Ltd.",
    "localName": "贵州磷化（集团）有限责任公司（瓮福＋开磷整合）",
    "country": "China",
    "cityRegion": "Guiyang, Guizhou (plants: Fuquan, Kaiyang, Xifeng, Weng'an; also Gansu/Sichuan/Fujian/Jiangsu/Heilongjiang bases)",
    "type": "Producer (SOE)",
    "productsGrades": "Industrial MAP (fire-retardant grade 磷酸二氢铵) + technical DAP + MKP (磷酸二氢钾) — all listed in fine-chemicals portfolio; water-soluble line: MAP, DAP, urea phosphate, MKP, APP; fertilizer MAP 55%/60% & DAP; battery-grade MAP 200,000 t/y (Kailin Mining sub)",
    "capacity": "8,000,000 t/y high-concentration phosphate fertilizers incl. Kailin Mining: 2.7 Mt/y DAP + 200kt/y powder MAP + 200kt/y battery-grade MAP; 17 Mt/y rock",
    "website": "https://www.guizhoulinhua.com",
    "address": "No.57 Shinan Road, Nanming District, Guiyang, Guizhou",
    "phone": "+86-851-85861789 (fax +86-851-85812481); national service hotline 400-996-7788",
    "email": "via website (not published)",
    "exportMarkets": "Exports to 100+ countries; >USD 1bn/y import-export total (Guizhou #1)",
    "classification": "A",
    "evidenceLinks": [
      "https://www.guizhoulinhua.com",
      "http://www.guizhoulinhua.com/%E7%B2%BE%E7%BB%86%E5%8C%96%E5%B7%A5",
      "https://www.guizhoulinhua.com/category/%E4%B8%9A%E5%8A%A1%E9%A2%86%E5%9F%9F-2/%E5%8C%96%E8%82%A5%E3%80%81%E9%A5%B2%E9%92%99",
      "https://www.guizhoulinhua.com/en/632.html"
    ],
    "notes": "Formed 2019 from Wengfu + Kailin merger — Guizhou SOE giant. Full water-soluble range (MAP/MKP/UP/APP) at industrial scale.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP",
      "MKP 0-52-34",
      "UP 17-44-0",
      "APP"
    ]
  },
  {
    "id": "yunnan-yuntianhua-co-ltd",
    "rank": 23,
    "name": "Yunnan Yuntianhua Co., Ltd.",
    "localName": "云南云天化股份有限公司",
    "country": "China",
    "cityRegion": "Kunming, Yunnan (MAP bases: Kunming/Jinning/Anning belt + Inner Mongolia etc.)",
    "type": "Producer (SOE, listed)",
    "productsGrades": "Water-soluble MAP 12-61-0 ('Meizile' 美滋乐 brand, 25kg, via Yunnan Yuntianhua Agri-Chain); fertilizer MAP/DAP; urea; NPK; feed DCP; phosphoric acid",
    "capacity": "10 Mt/y total fertilizers; 5.55 Mt/y phosphate fertilizers; 14.5 Mt/y rock dressing",
    "website": "https://www.yyth.com.cn",
    "address": "No.1417 Dianchi Road, Xishan District, Kunming, Yunnan",
    "phone": "+86-871-64327127 / 64327128 / 64327177; hotline 400-860-1912; International Marketing Center +86-871-64327067 (Dianchi Rd 1417)",
    "email": "zqb@yth.cn (securities office); Su Yun 苏云 suyun@yth.cn (Board Secretary)",
    "contactPerson": "Su Yun (Board Secretary); Xu Gangjun 徐刚军 (Securities Rep)",
    "exportMarkets": ">20% of China's phosphate exports; sales companies in Middle East & SE Asia",
    "classification": "A",
    "evidenceLinks": [
      "https://www.yyth.com.cn/lxwm.html",
      "https://www.yyth.com.cn/tzzgx.html",
      "https://www.1988.tv/pro/939402.html",
      "https://www.toutiao.com/article/7709717239092281882"
    ],
    "notes": "SSE 600096. Confirmed producer of technical water-soluble MAP 12-61-0 — the branded retail product proves food/fertigation-grade output; ICL holds a strategic partnership with the group.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP"
    ]
  },
  {
    "id": "yunnan-xiangfeng-industrial-group-co-ltd",
    "rank": 24,
    "name": "Yunnan Xiangfeng Industrial Group Co., Ltd.",
    "localName": "云南祥丰实业集团有限公司",
    "country": "China",
    "cityRegion": "Anning, Kunming, Yunnan",
    "type": "Producer + direct export department",
    "productsGrades": "DAP (53/57/64%) & MAP (powder); INDUSTRIAL-grade MAP; water-soluble fertilizers; TSP/SSP; ammonia; fluorine chemicals",
    "capacity": "3.2 Mt/y fertilizers + 670kt/y chemicals; China #4 DAP/MAP exporter (2019 data: #4 export volume)",
    "website": "https://www.xfhf.com",
    "address": "Xiangfeng Tower, No.2 Yuanshan North Road, Anning, Kunming, Yunnan 650300",
    "phone": "Group +86-871-68699020; domestic sales +86-871-68697569; EXPORT dept +86-871-68681111",
    "email": "Group: ynxfhf@126.com; domestic: ynxfhfsb@126.com; EXPORT: ynxfhfjckb@126.com",
    "contactPerson": "Shi Hongwei 史红卫 (North-China sales mgr / CPFIA contact, +86-131-8788-1012, shw@xfhf.com)",
    "exportMarkets": "Korea, Japan, Myanmar, Laos, Thailand, Vietnam, Cambodia, Malaysia, Singapore, Philippines, Indonesia, Afghanistan, India, Pakistan, Bangladesh, Australia, Brazil, Argentina, Chile, Uruguay, Tanzania, South Africa",
    "classification": "A",
    "evidenceLinks": [
      "http://xfhf.com/list/xfhfPC/1/21/auto/20/0.html",
      "https://xfhf.com/list/xfhfPC/1/24/auto/20/0.html",
      "http://cpfia.org/web/about-member-detail.php?id=182",
      "https://www.xfhf.com/list/xfhfPC/1/346/auto/20/0.html"
    ],
    "notes": "Private group est. 1988 with dedicated export department email/phone — the most export-ready MAP producer found in Yunnan.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP"
    ]
  },
  {
    "id": "kingenta-ecological-engineering-group-kingenta-n",
    "rank": 25,
    "name": "Kingenta Ecological Engineering Group — Kingenta Norstar Chemical Co., Ltd. (Guizhou) + Yunnan Zhongzheng Chemical",
    "localName": "金正大生态工程集团股份有限公司——金正大诺泰尔化学有限公司（贵州瓮安）＋云南中正化学",
    "country": "China",
    "cityRegion": "Weng'an Economic Zone, Guizhou (group HQ: Linyi, Shandong)",
    "type": "Producer",
    "productsGrades": "Water-soluble MAP 12-61-0 73% ('Norstar' brand, fully water-soluble); industrial MAP 160,000 t/y at Guizhou (76万吨/y total with Yunnan Zhongzheng); MKP 100,000 t/y line; battery-grade MAP (磷酸二氢铵) 400kt project; purified phosphoric acid 100kt; APP",
    "capacity": "Guizhou MAP 460kt/y (industrial 160kt + agro 300kt); MKP 100kt/y; battery MAP 400kt project; purified PA 100kt",
    "website": "https://www.kingenta.com",
    "address": "Weng'an Economic Development Zone (Circular Industry Park), Qiannan, Guizhou (plant); group: Linyi, Shandong",
    "phone": "via group website (no public direct-dial found)",
    "email": "via kingenta.com",
    "exportMarkets": "SE-Asia export focus (Guizhou base), domestic compound, new-energy LFP chain",
    "classification": "A",
    "evidenceLinks": [
      "https://www.wengan.gov.cn/xw/tzgg/202312/t20231222_83385632.html",
      "https://www.guizhou.gov.cn/ztzl/ssgybzxdflsxgydtp/sdgycy/xdhg/zdcp_5833072/202110/t20211009_70809601.html",
      "https://caifuhao.eastmoney.com/news/20260408124256677026070",
      "https://finance.eastmoney.com/a/202308152813156124.html"
    ],
    "notes": "Group SZSE 002470. Guizhou Norstar base: MKP 100kt/y + WS-MAP 12-61-0 — one of the few groups making BOTH key products at scale. NOTE: do not confuse with the separate HK-owned 'Norstar (China) Chemical' also in Weng'an.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP",
      "MKP 0-52-34",
      "APP"
    ]
  },
  {
    "id": "hebei-monband-water-soluble-fertilizer-co-ltd",
    "rank": 26,
    "name": "Hebei Monband Water Soluble Fertilizer Co., Ltd.",
    "localName": "河北萌邦（蒙邦）水溶肥料有限公司",
    "country": "China",
    "cityRegion": "Zhao County, Shijiazhuang, Hebei",
    "type": "Producer + exporter",
    "productsGrades": "Technical-grade MAP, MKP, calcium nitrate, ammonium sulphate (LinkedIn: 'Tech grade MAP, Calcium Nitrate, Ammonium Sulphate and MKP are our most [important products]'); WS NPK",
    "website": "https://en.monband.com",
    "address": "Industrial Park, 68 Crown Road, Zhao County, Shijiazhuang, Hebei 050000",
    "phone": "+86-311-85370180 (fax +86-311-85370178)",
    "email": "info@monband.com",
    "exportMarkets": "EGYPT — 'Quesna Monband MAP 12-61-0' and 'Quesna Monband MKP 0-52-34' registered with Egyptian Ministry of Agriculture (2023): direct China-Egypt JV/brand with Quesna, Egypt",
    "classification": "A",
    "evidenceLinks": [
      "https://en.monband.com/product/list-290.html",
      "https://kw.linkedin.com/company/hebei-monband-water-soluble-fertilizer-co-ltd",
      "https://www.bcinsightsearch.com/companies/hebei-monband-water-soluble-fertilizer-co-ltd",
      "https://agricultureegypt.com/News/41218/"
    ],
    "notes": "THE key China-Egypt case: Egyptian MOA records list 'Quesna Monbrand/Monband MAP 12-61-0 & MKP 0-52-34' — Monband already ships/supplies both target products to the Egyptian market through the Quesna brand.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "MKP 0-52-34",
      "K-Nitrate"
    ]
  },
  {
    "id": "hubei-potash-chemical-co-ltd",
    "rank": 27,
    "name": "Hubei Potash Chemical Co., Ltd. (Adolf Group)",
    "localName": "湖北钾盐化工有限公司（阿道夫集团）",
    "country": "China",
    "cityRegion": "Operations centre Wuhan, Hubei",
    "type": "Producer",
    "productsGrades": "MKP 99% high-purity fully water-soluble (0-52-0-34: P2O5 52%, K2O 34%); flash-soluble expanded MKP (膨化) for drip/aviation spraying; SOP; KCl processing",
    "capacity": "~100 t/day MKP output (self-declared); modern packing lines",
    "website": "http://hbjycn.com",
    "address": "Wuhan operations centre, Hubei (plant per corporate site)",
    "exportMarkets": "'Domestic and overseas agri-chemical partners' (site claim)",
    "classification": "B",
    "evidenceLinks": [
      "http://hbjycn.com"
    ],
    "notes": "Self-declared domestic & export MKP specialist with flash-soluble differentiation; no public phone/email — contact via website form, then verify plant.",
    "productMatrix": [
      "MKP 0-52-34"
    ]
  },
  {
    "id": "sichuan-chuanxi-phosphorus-chemical",
    "rank": 28,
    "name": "Sichuan Chuanxi Phosphorus Chemical (ex-SOE, now Bluesword member) — see Bluesword row",
    "localName": "四川川西磷化工（蓝剑集团成员厂）",
    "country": "China",
    "cityRegion": "Shifang, Sichuan",
    "type": "Producer (part of Bluesword Group)",
    "productsGrades": "Covered under Bluesword Chemical Group row (industrial MKP, MAP, phosphates)",
    "capacity": "see Bluesword row",
    "website": "http://www.scbsc.com",
    "address": "Shifang, Sichuan",
    "phone": "see Bluesword: +86-28-87825520",
    "email": "bschem@scbsc.com",
    "exportMarkets": "see Bluesword row",
    "classification": "A",
    "evidenceLinks": [
      "http://www.scbsc.com/cn/product.aspx",
      "https://baike.baidu.com/item/%E5%9B%9B%E5%B7%9D%E8%93%9D%E5%89%91%E5%B7%9D%E8%A5%BF%E7%A3%B7%E5%8C%96%E5%B7%A5%E6%9C%89%E9%99%90%E5%85%AC%E5%8F%B8/21033698"
    ],
    "notes": "Included as reference row: the historic Shifang industrial-MKP factory is part of Bluesword Group — use the Bluesword contacts.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "MKP 0-52-34"
    ]
  },
  {
    "id": "haifa-group",
    "rank": 29,
    "name": "Haifa Group (Haifa Chemicals)",
    "localName": "חברת חיפה כימיקלים",
    "country": "Israel",
    "cityRegion": "Haifa (Matam park); production: Israel, France, Canada",
    "type": "Producer",
    "productsGrades": "Haifa MKP(TM) 0-52-34 mono-potassium phosphate, technical grade (fertiligation & foliar); Poly-Feed WS NPK; potassium nitrate",
    "capacity": "MKP tonnage not public",
    "website": "https://www.haifa-group.com",
    "address": "Haifa, Israel (HQ); production sites Israel/France/Canada; blending: Brazil, South Africa",
    "phone": "+972-74-737-3737",
    "email": "media@haifa-group.com (media); sales via website contact form / partner zone",
    "exportMarkets": "Global — 19 subsidiaries worldwide",
    "classification": "A",
    "evidenceLinks": [
      "https://www.haifa-group.com/haifa-mkp%E2%84%A2-mono-potassium-phosphate-0-52-34",
      "https://www.haifa-group.com/contact-us"
    ],
    "notes": "Premium global MKP brand; typically the price benchmark in MENA. Production in Israel (Dead Sea potash advantage).",
    "productMatrix": [
      "MKP 0-52-34"
    ]
  },
  {
    "id": "icl-group-ltd",
    "rank": 30,
    "name": "ICL Group Ltd (ICL Fertilizers / ICL Growing Solutions)",
    "localName": "איי.סי.אל. גרופ",
    "country": "Israel",
    "cityRegion": "Tel Aviv (HQ); production Rotem/Negev + plants worldwide",
    "type": "Producer",
    "productsGrades": "MAP (monoammonium phosphate, incl. specialty/water-soluble lines via Rotem); MKP in specialty portfolio; potassium nitrate, SOP, specialty NPK",
    "website": "https://www.icl-group.com",
    "address": "23 Aranha Street, Tel Aviv, Israel (per SEC 20-F)",
    "phone": "+972-3-6844440 (HQ, per 20-F); ICL US ag: +1-864-309-4279",
    "email": "Chris.McClain@icl-group.com (ICL US growing solutions); general via icl-group.com/contact-us",
    "contactPerson": "Chris McClain (ICL US, growing solutions)",
    "exportMarkets": "Global; strategic partnership with Yunnan Yuntianhua (China) per 20-F",
    "classification": "A",
    "evidenceLinks": [
      "https://www.icl-group.com/contact-us",
      "https://icl-growingsolutions.com/en-us/agriculture/our-experts",
      "https://d18rn0p25nwr6d.cloudfront.net/CIK-0000941221/81f56c4a-cba3-4b0f-a6fa-90bf28288416.pdf"
    ],
    "notes": "One of only two global MKP/tech-MAP majors outside China; also partner of Yuntianhua. SEC CIK 941221.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP",
      "MKP 0-52-34"
    ]
  },
  {
    "id": "prayon-sa",
    "rank": 31,
    "name": "Prayon SA",
    "localName": "Prayon s.a.",
    "country": "Belgium",
    "cityRegion": "Engis (plants: Engis + Puurs)",
    "type": "Producer",
    "productsGrades": "Hortipray MKP 0-52-34; Hortipray MAP (12-61-0 technical grade, incl. anticalc version); SoluPray/PPA polyphosphates; phosphoric acid",
    "website": "https://www.prayon.com",
    "address": "Rue Joseph Wauters 144, B-4480 Engis, Belgium",
    "phone": "+32-4-273-92-11",
    "email": "ttheys@prayon.com (Tibaut Theys, General Manager); hleruth@prayon.com; AWavreille@prayon.com",
    "contactPerson": "Tibaut Theys (GM)",
    "exportMarkets": "Global horticulture markets; products registered in many countries (e.g. Albania registration list shows HORTIPRAY MAP / FAST GROW MAP 12-61-0)",
    "classification": "A",
    "evidenceLinks": [
      "https://www.essenscia.be/en/member_company/prayon",
      "https://fertiliser-society.org/prayon-booth",
      "https://www.bujqesia.gov.al/wp-content/uploads/2025/05/LISTA-E-PRODUKTEVE-PLEH%C3%8BRUESE-8-MAJ-2025.pdf"
    ],
    "notes": "Europe's key technical MAP/MKP producer. Egyptian HS 2835.39 imports show Belgium among top-3 origins (consistent with Prayon volumes).",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "MKP 0-52-34"
    ]
  },
  {
    "id": "van-iperen-international-bv",
    "rank": 32,
    "name": "Van Iperen International BV",
    "localName": "Van Iperen International B.V.",
    "country": "Netherlands",
    "cityRegion": "Westmaas, South Holland",
    "type": "Producer (specialty WS fertilizers)",
    "productsGrades": "Iperen MKP 0-52-34 horticultural grade; WS NPK (Iperen line); IPE technology; potassium sulphate etc.",
    "website": "https://www.vaniperen.com",
    "address": "Smidsweg 24, 3273 LK Westmaas, Netherlands (Bloomberg profile)",
    "email": "kony@iperen.com.cn (Van Iperen China, Haikou)",
    "exportMarkets": "Global horticulture; US subsidiary Van Iperen America (Miami); China office",
    "classification": "A",
    "evidenceLinks": [
      "https://www.vaniperen.com/fr/produits/engrais-phosphate-mono-potassique-mkp",
      "https://www.bloomberg.com/profile/company/1648523D:NA",
      "https://www.ifexflowerexpo.com/en-gb/exhibitors/exhibitor-details.org-3d141ef2-2ea6-4fb0-9ccf-96fe522f6d72.html"
    ],
    "notes": "Leading Dutch WS-fertilizer producer with confirmed MKP grade; Egyptian HS 3105.60 imports show Netherlands among 2025 origins.",
    "productMatrix": [
      "MKP 0-52-34"
    ]
  },
  {
    "id": "chemische-fabrik-budenheim-kg",
    "rank": 33,
    "name": "Chemische Fabrik Budenheim KG",
    "localName": "Chemische Fabrik Budenheim KG",
    "country": "Germany",
    "cityRegion": "Budenheim, Mainz",
    "type": "Producer",
    "productsGrades": "Monopotassium phosphate (MKP, food/technical grade) within phosphate salts range; speciality phosphates",
    "website": "https://www.budenheim.com",
    "address": "Budenheim, near Mainz, Germany",
    "email": "via budenheim.com contact form",
    "exportMarkets": "Global; Egypt HS 2835.39 imports from Germany (largest EU origin) consistent with Budenheim supply",
    "classification": "B",
    "evidenceLinks": [
      "https://www.researchandmarkets.com/reports/6286545/potassium-phosphate-market-strategic-analysis",
      "https://www.linkedin.com/pulse/where-does-north-america-food-grade-phosphates-market-go-h981f"
    ],
    "notes": "Named a 'legacy institutional core' producer of potassium phosphates. Egypt imports from Germany $0.6-1.7M/y of other phosphates (2835.39) — largely consistent with Budenheim MKP/food phosphates.",
    "productMatrix": [
      "MKP 0-52-34",
      "Food grade"
    ]
  },
  {
    "id": "lifosa-ab",
    "rank": 34,
    "name": "Lifosa AB (EuroChem Group)",
    "localName": "AB „Lifosa“",
    "country": "Lithuania",
    "cityRegion": "Kedainiai",
    "type": "Producer",
    "productsGrades": "MAP 12-52-0; soluble crystalline MAP line 30,000 t/y (since 2017); DAP; NPS; feed phosphates",
    "capacity": "~1 Mt/y DAP/MAP/NPS + 30kt/y crystalline MAP",
    "website": "https://www.eurochem.com / https://www.lifosa.lt",
    "address": "Kedainiai, Lithuania",
    "email": "via eurochem.com",
    "exportMarkets": "Europe, global",
    "classification": "A",
    "evidenceLinks": [
      "https://en.wikipedia.org/wiki/Lifosa",
      "http://www.sulphuric-acid.com/sulphuric-acid-on-the-web/acid%20plants/AB%20Lifosa.htm",
      "https://helcom.fi/wp-content/uploads/2025/09/Background-report-on-phosphogypsum-sites-and-best-practices_BSEP207.pdf"
    ],
    "notes": "RED FLAG: production SUSPENDED across all products (Argus/Sulphuric-acid.com, Aug-Oct 2026). Verify restart before any enquiry — EU sanctions on Russian parent EuroChem.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP"
    ]
  },
  {
    "id": "eurochem-group-ag",
    "rank": 35,
    "name": "EuroChem Group AG",
    "localName": "EuroChem Group AG",
    "country": "Switzerland (HQ)",
    "cityRegion": "Zug",
    "type": "Producer (parent of Lifosa)",
    "productsGrades": "MAP/DAP (via Lifosa, Lithuania); NPK; nitrogen fertilizers",
    "website": "https://www.eurochem.com",
    "address": "Baarerstrasse 37, 6300 Zug, Switzerland",
    "email": "via eurochem.com",
    "exportMarkets": "Global",
    "classification": "B",
    "evidenceLinks": [
      "https://www.zoominfo.com/c/eurochem-group/369077411",
      "https://www.scribd.com/document/435972622/2017-Annual-Report-EuroChem-Group-AG"
    ],
    "notes": "Holding company — route MAP/MKP enquiries via Lifosa. Sanctions/compliance review needed for Russian-linked groups.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP"
    ]
  },
  {
    "id": "phosagro",
    "rank": 36,
    "name": "PhosAgro (PJSC)",
    "localName": "ФосАгро",
    "country": "Russia",
    "cityRegion": "Moscow (HQ); plants Apatity/Cherepovets/Balakovo",
    "type": "Producer",
    "productsGrades": "Ammophos (MAP 12-52) incl. WATER-SOLUBLE ammophos grade (supplies to Central Asia); DAP; NPK; feed phosphates",
    "capacity": "Largest European phosphate fertilizer producer",
    "website": "https://www.phosagro.com",
    "address": "Moscow, Russia (Bld 1, 55/1 Texakovskoy? — verify)",
    "phone": "+7-495-232-96-89 (fax +7-495-956-19-02)",
    "email": "info@phosagro.ru",
    "exportMarkets": "Global incl. Central & Middle Asia water-soluble ammophos; Russian state agro-registry brands",
    "classification": "A",
    "evidenceLinks": [
      "https://www.bcinsightsearch.com/companies/pjsc-phosagro-ag",
      "https://top-zerno.ru/en/fosagro",
      "https://cyberleninka.ru/article/n/obzornyy-analiz-dostupnyh-tehnologiy-vodorastvorimyh-fosforosoderzhaschih-udobreniy"
    ],
    "notes": "Russian-origin shipments to Egypt visible in HS 3105.60/2835.39 data (~$139k 2024). Sanctions/compliance review recommended for Egyptian buyers.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP"
    ]
  },
  {
    "id": "gomel-chemical-plant-jsc",
    "rank": 37,
    "name": "Gomel Chemical Plant JSC",
    "localName": "ОАО «Гомельский химический завод»",
    "country": "Belarus",
    "cityRegion": "Gomel",
    "type": "Producer",
    "productsGrades": "Ammophos (MAP 12-52 granular/powder); sulfoammophos; NPK; ammophosphate",
    "capacity": "Belarus' largest phosphate producer",
    "website": "https://gcp.by",
    "address": "5 Khimzavodskaya St., Gomel 246026, Republic of Belarus",
    "phone": "+375-232-79-45-48; +375-232-41-48-81",
    "exportMarkets": "Wide rail exports 2025-2026 (Belarusian rail stats) incl. Russia, CIS, beyond",
    "classification": "B",
    "evidenceLinks": [
      "http://cn.infomine.ru/page1040",
      "https://belzhd.info/en/statistics/railway-export-of-fertilizers-and-related-products-from-belarus-2025-and-january-april-2026",
      "https://investinbelarus.by/upload/medialibrary/ba3/em10c3lvrkpjus1c6vvbswawu4wcpt1y/KHimicheskaya-i-neftekhimicheskaya-otrasl-v-Respublike-Belarus-ENG.pdf"
    ],
    "notes": "Major MAP (ammophos) exporter. Belarus sanctions regime — check Egyptian bank/insurance acceptance before trading.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "Fertilizer MAP"
    ]
  },
  {
    "id": "kazphosphate-llp",
    "rank": 38,
    "name": "Kazphosphate LLP",
    "localName": "ТОО «Казфосфат»",
    "country": "Kazakhstan",
    "cityRegion": "HQ Almaty; production Taraz (Zhambyl region)",
    "type": "Producer",
    "productsGrades": "Ammophos (MAP, granular concentrated NP); sulfoammophos; feed TCP; phosphoric acid; yellow phosphorus",
    "capacity": "Kazakhstan's only integrated phosphate producer (mining-to-fertilizer)",
    "website": "https://www.kpp.kz",
    "address": "HQ: 8 Zhamal Omarova St., Almaty; production office: Taraz, Zhambyl region",
    "phone": "+7-727-330-56-00 / 330-56-01 (reception); ammophos export desk +7-727-330-56-03",
    "email": "almaty@kpp.kz (HQ & ammophos export); info@kazchem.kz (domestic sales)",
    "exportMarkets": "Export-oriented (Central Asia, beyond); complete production cycle",
    "classification": "A",
    "evidenceLinks": [
      "https://www.kpp.kz/en/contacts",
      "https://admin.kpp.kz/storage/docs/Products_kpp.kz.pdf",
      "https://www.kpp.kz/en/about"
    ],
    "notes": "The only MAP producer in Central Asia — interesting for Egypt buyers seeking non-Chinese, non-sanctioned alternatives. Grade is fertilizer-class ammophos.",
    "productMatrix": [
      "Fertilizer MAP"
    ]
  },
  {
    "id": "ocp-group",
    "rank": 39,
    "name": "OCP Group",
    "localName": "المجموعة الشريفة للفوسفاط (OCP)",
    "country": "Morocco",
    "cityRegion": "Casablanca (HQ); Jorf Lasfar industrial complex",
    "type": "Producer",
    "productsGrades": "MAP 11-52-0 (fertilizer grade); DAP; TSP; phosphoric acid; NPK (custom blends). No public technical 12-61-0 line — fertilizer grades only",
    "capacity": "Jorf Lasfar: world's largest integrated phosphate fertilizer platform",
    "website": "https://www.ocpgroup.ma",
    "address": "Casablanca, Morocco (HQ); Jorf Lasfar, Morocco",
    "email": "via ocpgroup.ma contact form",
    "exportMarkets": "Global; new Brazil processing plant (Sao Luis, Maranhao)",
    "classification": "A",
    "evidenceLinks": [
      "https://www.ocpgroup.ma/en",
      "https://www.ocpgroup.ma/en/what-we-do/industrial-operations",
      "https://en.wikipedia.org/wiki/OCP_Group"
    ],
    "notes": "World's biggest phosphate group — relevant for FERTILIZER-grade MAP only (11-52-0); technical 12-61-0 remains a China/Israel/Belgium specialty.",
    "productMatrix": [
      "Fertilizer MAP"
    ]
  },
  {
    "id": "ma-aden-phosphate-company",
    "rank": 40,
    "name": "Ma'aden Phosphate Company (Saudi Arabian Mining Co.)",
    "localName": "شركة التعدين العربية السعودية — شركة فوسفات",
    "country": "Saudi Arabia",
    "cityRegion": "Al Khobar (PBC office); plants Ras Al Khair & Wa'ad Al Shamal",
    "type": "Producer",
    "productsGrades": "DAP/MAP; ammonia; phosphoric acid; NP products",
    "capacity": "Waad Al Shamal + Ras Al Khair integrated complexes (multi-Mt/y)",
    "website": "https://www.maaden.com.sa",
    "address": "P.O. Box 32001, Al Khobar 31952, Saudi Arabia",
    "phone": "+966-13-831-4152",
    "email": "via maaden.com.sa",
    "exportMarkets": "Asia-focused exports incl. Egypt-region markets",
    "classification": "A",
    "evidenceLinks": [
      "https://abc-gcc.net/companies/3/11264/maaden-phosphate-company-mpc",
      "https://www.volza.com/company-profile/maaden-waad-al-shamal-phosphate-co-68910772",
      "https://www.facebook.com/mwspc"
    ],
    "notes": "Gulf-scale DAP/MAP producer; Saudi-origin MKP/MAP blends visible in Egypt's HS 3105.60 import data ($57-101k/y).",
    "productMatrix": [
      "Fertilizer MAP"
    ]
  },
  {
    "id": "the-mosaic-company",
    "rank": 41,
    "name": "The Mosaic Company",
    "localName": "The Mosaic Company",
    "country": "USA",
    "cityRegion": "Tampa, Florida (HQ); mines Florida/Lrazil",
    "type": "Producer",
    "productsGrades": "MAP 11-52-0; DAP; MicroEssentials; potash; also Brazil operations (Mosaic Fertilizantes)",
    "capacity": "Global phosphate leader; Plant City FL facility closed",
    "website": "https://www.mosaicco.com",
    "address": "101 E Kennedy Blvd, Suite 2500, Tampa, FL 33602, USA",
    "phone": "+1-800-918-8270",
    "email": "via mosaicco.com",
    "exportMarkets": "Global (40+ countries)",
    "classification": "A",
    "evidenceLinks": [
      "https://www.zoominfo.com/c/the-mosaic-co/53117809",
      "https://www.usitc.gov/publications/701_731/pub5172.pdf"
    ],
    "notes": "Filed US countervailing-duty petitions on Moroccan/Russian phosphate — context for MAP pricing. Fertilizer grades only (no technical 12-61-0).",
    "productMatrix": [
      "Fertilizer MAP"
    ]
  },
  {
    "id": "nutrien-ltd",
    "rank": 42,
    "name": "Nutrien Ltd.",
    "localName": "Nutrien Ltd.",
    "country": "Canada",
    "cityRegion": "Saskatoon, Saskatchewan (HQ); phosphate ops Alberta/Florida",
    "type": "Producer",
    "productsGrades": "MAP (phosphate segment); DAP; potash; nitrogen. RED FLAG: Redwater (Alberta) MAP plant CLOSED — last railcar shipped (2024); phosphate ops restructured",
    "website": "https://www.nutrien.com",
    "address": "211 19th Street East, Suite 1700, Saskatoon, SK S7K 5R6, Canada",
    "phone": "+1-306-933-8500",
    "email": "via nutrien.com",
    "exportMarkets": "North America focus",
    "classification": "A",
    "evidenceLinks": [
      "https://www.nutrien.com/news/stories/going-map-redwater",
      "https://www.nutrien.com/news/stories/revamping-nutriens-phosphate-operations",
      "https://www.globaldata.com/company-profile/nutrien-ltd/locations"
    ],
    "notes": "Verify remaining MAP availability (Aurora/White Springs) before enquiry — Redwater MAP exit confirmed by company.",
    "productMatrix": [
      "Fertilizer MAP"
    ]
  },
  {
    "id": "j-r-simplot-company",
    "rank": 43,
    "name": "J.R. Simplot Company",
    "localName": "J.R. Simplot Company",
    "country": "USA",
    "cityRegion": "Boise, Idaho (HQ); phosphate plants Pocatello & Soda Springs (ID), Vernal (UT)",
    "type": "Producer",
    "productsGrades": "MAP (Simplot AgriBusiness); DAP; NPK",
    "website": "https://www.simplot.com",
    "address": "P.O. Box 27, Boise, ID 83707-0027, USA",
    "phone": "+1-208-336-2110",
    "email": "via simplot.com contact",
    "exportMarkets": "North America focus",
    "classification": "A",
    "evidenceLinks": [
      "https://www.simplot.com/contact-us",
      "https://www.dtnpf.com/agriculture/web/ag/news/business-inputs/article/2023/07/12/j-r-simplot-fix-hazardous-waste"
    ],
    "notes": "Privately-held agribusiness; fertilizer-grade MAP from Idaho rock. Not a technical-MAP/MKP source.",
    "productMatrix": [
      "Fertilizer MAP"
    ]
  },
  {
    "id": "innophos",
    "rank": 44,
    "name": "Innophos (Phosphate Specialties, One Rock Capital)",
    "localName": "Innophos, Inc.",
    "country": "USA",
    "cityRegion": "Cranbury, New Jersey (HQ); plants Chicago Heights IL, Nashville TN etc.",
    "type": "Producer",
    "productsGrades": "Water-soluble MAP, DAP, MKP and phosphoric acid for plant nutrition/horticulture (Plant Nutrition line)",
    "website": "https://www.innophos.com",
    "address": "259 Prospect Plains Road, Building A, Cranbury, NJ 08512, USA",
    "phone": "+1-800-243-5052",
    "email": "Qualityassurance@innophos.com",
    "exportMarkets": "Americas horticulture market",
    "classification": "A",
    "evidenceLinks": [
      "https://www.innophos.com/markets/industrial-specialties/plant-nutrition",
      "https://www.pharmacompass.com/contact-details-innophos"
    ],
    "notes": "One of the few Western water-soluble MAP+MKP producers; US imposed anti-dumping duties on Chinese MKP (ITC), boosting Innophos relevance.",
    "productMatrix": [
      "TG-MAP 12-61-0",
      "MKP 0-52-34"
    ]
  },
  {
    "id": "green-vision-technical-services-greenfert",
    "rank": 45,
    "name": "Green Vision Technical Services — 'Greenfert' (India)",
    "localName": "Green Vision Technical Services, Nashik",
    "country": "India",
    "cityRegion": "Nashik, Maharashtra",
    "type": "Producer + exporter",
    "productsGrades": "MKP 0-52-34 (P2O5 min 52%) — CIB-registered straight nutrient; other WS nutrients",
    "website": "https://www.fertilizerindia.com",
    "address": "Nashik, Maharashtra, India",
    "email": "via fertilizerindia.com",
    "exportMarkets": "India + export",
    "classification": "B",
    "evidenceLinks": [
      "https://www.fertilizerindia.com/products/monopotassium-phosphate-mkp-0-52-34.html",
      "https://www.kolosglobal.com/fertilizers/monopotassium-phosphate-mkp"
    ],
    "notes": "Representative of India's small MKP producers/exporters (others: Ankita Organics, Growrich Agrotech — mostly blender/trader scale). India is NOT a major MKP production hub; China remains dominant.",
    "productMatrix": [
      "MKP 0-52-34"
    ]
  }
];

/** MOA-registered Egyptian buyers mapped to the best-fit factories. */
export const EGYPT_MARKET_FIT: EgyptMarketFitRow[] = [
  {
    "rank": 1,
    "buyerAr": "قويسنا مونباند",
    "englishName": "Quesna Monband (El Quesna Fertilizers)",
    "productsRegistered": "Quesna Monband MAP 12-61-0 (TG-MAP); Quesna Monband MKP 0-52-34",
    "origin": "China (Monband)",
    "classification": "A",
    "date": "2023",
    "supplierFit": "PROVEN PAIR — Monband (Hebei) is the Chinese factory behind the 'Quesna Monband' brand: the model case for a China-Egypt MAP/MKP supply chain. Approach Monband for direct factory pricing and similar JV structures with other Egyptian distributors."
  },
  {
    "rank": 2,
    "buyerAr": "النجماتين",
    "englishName": "Al-Nagmatain Fertilizers",
    "productsRegistered": "UP 17-44-0; MAP; MKP (potassium phosphate)",
    "origin": "China",
    "classification": "A",
    "date": "2023",
    "supplierFit": "Full fertigation phosphate range from China — target for Shifang specialists (Jinda, Huarong, Anda) offering MAP+MKP+UP in one container."
  },
  {
    "rank": 3,
    "buyerAr": "المنير للزراعة والثروة الحيوانية",
    "englishName": "Al Munir for Agriculture & Livestock ('Govar' brand)",
    "productsRegistered": "Govar MKP; Govar MAP; Govar phosphoric acid (+Spain: Salkyoza Sprento)",
    "origin": "China, Spain",
    "classification": "A",
    "date": "2023",
    "supplierFit": "Dual-origin (China + Spain) MKP/MAP importer — offer China factory price vs Spanish specialty (Van Iperen / Prayon alternatives)."
  },
  {
    "rank": 4,
    "buyerAr": "طيبة للتجارة والتوكيلات والتنمية الزراعية",
    "englishName": "Taiba for Trade & Agricultural Development ('Delta Mon' brand)",
    "productsRegistered": "Delta Mon MAP; Delta Mon MKP; Delta Mon UP (China); Gro Green Black Magic (Belgium)",
    "origin": "China, Belgium",
    "classification": "A",
    "date": "2023",
    "supplierFit": "China fertigation range + Belgian specialty — natural fit for the Shifang MAP/MKP cluster."
  },
  {
    "rank": 5,
    "buyerAr": "فرتيبلكس مصر",
    "englishName": "Fertiblex Egypt",
    "productsRegistered": "Fertiblex MKP; Fertiblex MAP GG; EDDHA chelates",
    "origin": "France",
    "classification": "A",
    "date": "2023",
    "supplierFit": "Only French MAP/MKP registration — European-sourcing buyer; Chinese factories can compete on price for MKP/MAP raw material."
  },
  {
    "rank": 6,
    "buyerAr": "الأهلية",
    "englishName": "Al Ahlia Fertilizers",
    "productsRegistered": "E-Zone MAP",
    "origin": "China",
    "classification": "A",
    "date": "2019",
    "supplierFit": "Historical MAP import registration — re-approach with current TG-MAP offers."
  },
  {
    "rank": 7,
    "buyerAr": "إيفرجرو (منافس محلي)",
    "englishName": "Evergrow (local producer — competitor)",
    "productsRegistered": "Produces SOP, WS NPK, MKP, UP locally (Mannheim + blending)",
    "origin": "Local",
    "classification": "D",
    "date": "2023",
    "supplierFit": "COMPETITOR NOTE: local MKP/UP production exists — imports face local competition; verify Evergrow's 2026 operational status first."
  },
  {
    "rank": 8,
    "buyerAr": "بون (منافس محلي)",
    "englishName": "BON (local producer — competitor)",
    "productsRegistered": "Local MKP-based water-soluble line (Botafos etc.)",
    "origin": "Local",
    "classification": "D",
    "date": "2023",
    "supplierFit": "COMPETITOR NOTE: local MKP-based formulations — niche but present."
  }
];

/** Top 15 suppliers to approach first, with the first action for each. */
export const PRIORITY_SUPPLIERS: PrioritySupplier[] = [
  {
    "rank": 1,
    "company": "Hebei Monband Water Soluble Fertilizer (China)",
    "location": "Shijiazhuang, Hebei",
    "classification": "A",
    "keyProducts": "TG-MAP 12-61-0 + MKP 0-52-34",
    "whyForEgypt": "PROVEN Egypt supply chain: 'Quesna Monband MAP 12-61-0' & 'MKP 0-52-34' already registered by Egyptian MOA (2023). Direct factory behind an Egyptian brand.",
    "firstAction": "Email info@monband.com / call +86-311-85370180 — propose replicating the Quesna model with other Egyptian distributors."
  },
  {
    "rank": 2,
    "company": "Chongqing Ansheng Potassium Industry ANSJ (China)",
    "location": "Chongqing",
    "classification": "A",
    "keyProducts": "MKP 0-52-34 (99.8% SGS), UP, KN",
    "whyForEgypt": "MKP specialist with EU REACH, English WhatsApp contact, and EGYPT already on its served-markets list; near Guoyuan Port.",
    "firstAction": "WhatsApp +86-189-7130-1317 (Michael) — request FOB quote + SGS/REACH docs for a 25t MKP trial to Alexandria."
  },
  {
    "rank": 3,
    "company": "Sichuan Development Lomon (China)",
    "location": "Mianzhu, Deyang, Sichuan",
    "classification": "A",
    "keyProducts": "Industrial MAP 400kt/y (#1 worldwide) + MKP",
    "whyForEgypt": "World's largest industrial-MAP & MKP base; ~50% of China's MKP exports. Best for large-volume technical MAP contracts.",
    "firstAction": "Call switchboard +86-838-6100000 and ask for export dept; or approach via SZSE 002312 IR contacts."
  },
  {
    "rank": 4,
    "company": "Shifang Huarong Chemical (China)",
    "location": "Shifang, Sichuan",
    "classification": "A",
    "keyProducts": "MKP (REACH) + technical MAP + UP + KN",
    "whyForEgypt": "One-stop Shifang factory with named English-speaking export directors (Vivian Chang, Qiana Yin) and mobile/WeChat.",
    "firstAction": "Email sales01@schuarong.com; WeChat/WhatsApp mobile +86-181-4251-0291 for MKP + TG-MAP combined quote."
  },
  {
    "rank": 5,
    "company": "Sichuan Shifang Jinda Chemical (China)",
    "location": "Shifang, Sichuan",
    "classification": "A",
    "keyProducts": "MAP 30kt + MKP 20kt + UP + DKP",
    "whyForEgypt": "Full target-product range with a dedicated export department and published export emails (Ariel/Yang Cong).",
    "firstAction": "Email ariel@cn-jdchem.com and xm@cn-jdchem.com — request 12-61-0 + 0-52-34 + UP combined container quote."
  },
  {
    "rank": 6,
    "company": "Shifang Anda / Anda Nongsen (China)",
    "location": "Shifang, Sichuan",
    "classification": "A",
    "keyProducts": "TG-MAP 12-61-0 99% (thermal) + MKP + APP + UP",
    "whyForEgypt": "Thermal-process technical MAP + Guizhou sister plant (Julisheng) adding MKP capacity, exporting to 19 countries.",
    "firstAction": "Email sales@anda-chem.com with spec sheet request (99% thermal MAP vs wet-process price comparison)."
  },
  {
    "rank": 7,
    "company": "Yunnan Xiangfeng Group (China)",
    "location": "Anning, Kunming, Yunnan",
    "classification": "A",
    "keyProducts": "Industrial MAP + fertilizer MAP/DAP",
    "whyForEgypt": "China #4 MAP/DAP exporter group with a dedicated EXPORT department (email + phone published) and 3.2 Mt/y capacity.",
    "firstAction": "Email export dept ynxfhfjckb@126.com / call +86-871-68681111 for industrial MAP to Alexandria."
  },
  {
    "rank": 8,
    "company": "Yunnan Yuntianhua Co. (China)",
    "location": "Kunming, Yunnan",
    "classification": "A",
    "keyProducts": "WS MAP 12-61-0 'Meizile' + fertilizer MAP; 5.55 Mt/y P-ferts",
    "whyForEgypt": "Listed SOE producing branded water-soluble MAP 12-61-0; International Marketing Center in Kunming; >20% of China phosphate exports.",
    "firstAction": "Call International Marketing Center +86-871-64327067; ask for WS-MAP 12-61-0 export terms (25kg bags)."
  },
  {
    "rank": 9,
    "company": "Sichuan Bluesword Chemical Group (China)",
    "location": "Shifang, Sichuan",
    "classification": "A",
    "keyProducts": "MKP 70kt + MAP/DAP 100kt + UP 40kt (REACH/HACCP/Kosher/Halal)",
    "whyForEgypt": "China's largest fully water-soluble fertilizer producer; 60% exported; food-grade lines available.",
    "firstAction": "Email bschem@scbsc.com — request MKP + UP export quote and certificates pack."
  },
  {
    "rank": 10,
    "company": "Kingenta Norstar Chemical (China)",
    "location": "Weng'an, Guizhou",
    "classification": "A",
    "keyProducts": "WS MAP 12-61-0 73% + MKP 100kt/y + industrial MAP 160kt/y",
    "whyForEgypt": "One of the few groups making BOTH products at scale; Guizhou rock integration (76万吨 MAP incl. Yunnan Zhongzheng).",
    "firstAction": "Via kingenta.com procurement page — ask Guizhou Norstar export desk for MKP + 12-61-0 specs."
  },
  {
    "rank": 11,
    "company": "Guizhou Chanhen Chemical (China)",
    "location": "Fuquan, Guizhou",
    "classification": "A",
    "keyProducts": "Technical MAP (core) + MKP",
    "whyForEgypt": "Listed (SZSE 002895) technical-MAP specialist with published emails and Chengdu/Fuquan phones.",
    "firstAction": "Email chanhen@chanhen.com for TG-MAP export volumes and grades."
  },
  {
    "rank": 12,
    "company": "Sichuan Linxinjuli Chemical (China)",
    "location": "Shifang, Sichuan",
    "classification": "B",
    "keyProducts": "Thermal-process MAP 12-61-0 99%",
    "whyForEgypt": "Pure thermal-process 12-61-0 producer with direct manager mobile published on B2B store.",
    "firstAction": "Call manager Wei Changhua +86-138-8109-4531 / landline +86-838-8237217."
  },
  {
    "rank": 13,
    "company": "Xinyangfeng / Hubei Ezhong (China)",
    "location": "Jingmen / Zhongxiang, Hubei",
    "classification": "A",
    "keyProducts": "Industrial MAP 150kt/y (Yonfer) + direct-export industrial MAP (Ezhong)",
    "whyForEgypt": "Proven industrial-MAP exporters (Yonfer shipped 1,400 t to Turkey); IPO-prospectus-verified export channels.",
    "firstAction": "Email 000902@yonfer.com (Yonfer) or service@hubeiezhong.com (Ezhong) for industrial MAP CNF Alexandria."
  },
  {
    "rank": 14,
    "company": "Prayon SA (Belgium)",
    "location": "Engis, Belgium",
    "classification": "A",
    "keyProducts": "Hortipray MKP 0-52-34 + Hortipray MAP (tech)",
    "whyForEgypt": "EU technical MAP/MKP benchmark — useful as quality alternative and price reference for Egyptian premium buyers.",
    "firstAction": "Email GM Tibaut Theys ttheys@prayon.com; phone +32-4-273-92-11."
  },
  {
    "rank": 15,
    "company": "Van Iperen International (Netherlands)",
    "location": "Westmaas, Netherlands",
    "classification": "A",
    "keyProducts": "Iperen MKP 0-52-34 horticultural grade",
    "whyForEgypt": "Dutch specialty WS producer; supplies Spain-Egypt style premium channels; has a China office for logistics flexibility.",
    "firstAction": "Via vaniperen.com contact form; China liaison kony@iperen.com.cn."
  }
];

/** Egypt trade data from UN Comtrade, 2022-2025. */
export const EGYPT_TRADE_DATA: EgyptTradeRow[] = [
  {
    "year": 2022,
    "hs": "3105.30",
    "product": "MAP (incl. technical)",
    "partner": "World",
    "valueUsd": 257870,
    "weightKg": 248862
  },
  {
    "year": 2022,
    "hs": "3105.30",
    "product": "MAP (incl. technical)",
    "partner": "Jordan",
    "valueUsd": 207732,
    "weightKg": 200476
  },
  {
    "year": 2022,
    "hs": "3105.30",
    "product": "MAP (incl. technical)",
    "partner": "Turkey",
    "valueUsd": 35990,
    "weightKg": 34733
  },
  {
    "year": 2022,
    "hs": "3105.30",
    "product": "MAP (incl. technical)",
    "partner": "Spain",
    "valueUsd": 14148,
    "weightKg": 13653
  },
  {
    "year": 2023,
    "hs": "3105.30",
    "product": "MAP (incl. technical)",
    "partner": "World",
    "valueUsd": 129383,
    "weightKg": 189694
  },
  {
    "year": 2023,
    "hs": "3105.30",
    "product": "MAP (incl. technical)",
    "partner": "China",
    "valueUsd": 129383,
    "weightKg": 189694
  },
  {
    "year": 2024,
    "hs": "3105.30",
    "product": "MAP (incl. technical)",
    "partner": "World",
    "valueUsd": 176898,
    "weightKg": 273389
  },
  {
    "year": 2024,
    "hs": "3105.30",
    "product": "MAP (incl. technical)",
    "partner": "Jordan",
    "valueUsd": 121430,
    "weightKg": 187666
  },
  {
    "year": 2024,
    "hs": "3105.30",
    "product": "MAP (incl. technical)",
    "partner": "China",
    "valueUsd": 55468,
    "weightKg": 85724
  },
  {
    "year": 2025,
    "hs": "3105.30",
    "product": "MAP (incl. technical)",
    "partner": "World",
    "valueUsd": 138539,
    "weightKg": 196538
  },
  {
    "year": 2025,
    "hs": "3105.30",
    "product": "MAP (incl. technical)",
    "partner": "China",
    "valueUsd": 138539,
    "weightKg": 196538
  },
  {
    "year": 2022,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "World",
    "valueUsd": 2608543,
    "weightKg": 1230732
  },
  {
    "year": 2022,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Spain",
    "valueUsd": 1570987,
    "weightKg": 741205
  },
  {
    "year": 2022,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "China",
    "valueUsd": 836963,
    "weightKg": 394886
  },
  {
    "year": 2022,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Italy",
    "valueUsd": 176153,
    "weightKg": 83111
  },
  {
    "year": 2022,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "USA",
    "valueUsd": 24440,
    "weightKg": 11531
  },
  {
    "year": 2023,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "World",
    "valueUsd": 1796346,
    "weightKg": 918083
  },
  {
    "year": 2023,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "China",
    "valueUsd": 831698,
    "weightKg": 425067
  },
  {
    "year": 2023,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Spain",
    "valueUsd": 532931,
    "weightKg": 272373
  },
  {
    "year": 2023,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Jordan",
    "valueUsd": 143720,
    "weightKg": 73453
  },
  {
    "year": 2023,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "USA",
    "valueUsd": 118476,
    "weightKg": 60551
  },
  {
    "year": 2023,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Italy",
    "valueUsd": 105712,
    "weightKg": 54028
  },
  {
    "year": 2023,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Saudi Arabia",
    "valueUsd": 56559,
    "weightKg": 28907
  },
  {
    "year": 2023,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Turkey",
    "valueUsd": 7250,
    "weightKg": 3705
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "World",
    "valueUsd": 2153431,
    "weightKg": 1320451
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Spain",
    "valueUsd": 973076,
    "weightKg": 596676
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "China",
    "valueUsd": 312242,
    "weightKg": 191462
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Jordan",
    "valueUsd": 221608,
    "weightKg": 135887
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Australia",
    "valueUsd": 179180,
    "weightKg": 109870
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Russia",
    "valueUsd": 138812,
    "weightKg": 85117
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Saudi Arabia",
    "valueUsd": 101122,
    "weightKg": 62006
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Italy",
    "valueUsd": 72349,
    "weightKg": 44364
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Turkey",
    "valueUsd": 58368,
    "weightKg": 35790
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Germany",
    "valueUsd": 45166,
    "weightKg": 27695
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Portugal",
    "valueUsd": 11074,
    "weightKg": 6790
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "World",
    "valueUsd": 2625524,
    "weightKg": 1516283
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Spain",
    "valueUsd": 1337342,
    "weightKg": 772337
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "China",
    "valueUsd": 901186,
    "weightKg": 520450
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Jordan",
    "valueUsd": 118459,
    "weightKg": 68412
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Turkey",
    "valueUsd": 117554,
    "weightKg": 67889
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Germany",
    "valueUsd": 70000,
    "weightKg": 40426
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Saudi Arabia",
    "valueUsd": 57533,
    "weightKg": 33226
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "MKP / P+K fertilizers",
    "partner": "Italy",
    "valueUsd": 23450,
    "weightKg": 13543
  },
  {
    "year": 2022,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "World",
    "valueUsd": 10334717,
    "weightKg": 3617575
  },
  {
    "year": 2022,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "China",
    "valueUsd": 7803477,
    "weightKg": 2731537
  },
  {
    "year": 2022,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Germany",
    "valueUsd": 1187156,
    "weightKg": 415553
  },
  {
    "year": 2022,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Thailand",
    "valueUsd": 489818,
    "weightKg": 171457
  },
  {
    "year": 2022,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "France",
    "valueUsd": 326120,
    "weightKg": 114155
  },
  {
    "year": 2022,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Belgium",
    "valueUsd": 206312,
    "weightKg": 72218
  },
  {
    "year": 2022,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Russia",
    "valueUsd": 130666,
    "weightKg": 45738
  },
  {
    "year": 2022,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Poland",
    "valueUsd": 75657,
    "weightKg": 26483
  },
  {
    "year": 2022,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Slovenia",
    "valueUsd": 53940,
    "weightKg": 18881
  },
  {
    "year": 2022,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Turkey",
    "valueUsd": 45092,
    "weightKg": 15784
  },
  {
    "year": 2023,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "World",
    "valueUsd": 7573739,
    "weightKg": 2783928
  },
  {
    "year": 2023,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "China",
    "valueUsd": 5061007,
    "weightKg": 1860307
  },
  {
    "year": 2023,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Germany",
    "valueUsd": 1722742,
    "weightKg": 633239
  },
  {
    "year": 2023,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "France",
    "valueUsd": 485747,
    "weightKg": 178549
  },
  {
    "year": 2023,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Thailand",
    "valueUsd": 232460,
    "weightKg": 85447
  },
  {
    "year": 2023,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Belgium",
    "valueUsd": 48381,
    "weightKg": 17784
  },
  {
    "year": 2024,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "World",
    "valueUsd": 9277635,
    "weightKg": 4252352
  },
  {
    "year": 2024,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "China",
    "valueUsd": 7797482,
    "weightKg": 3573932
  },
  {
    "year": 2024,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Germany",
    "valueUsd": 575064,
    "weightKg": 263577
  },
  {
    "year": 2024,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Belgium",
    "valueUsd": 248615,
    "weightKg": 113951
  },
  {
    "year": 2024,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Czechia",
    "valueUsd": 201603,
    "weightKg": 92404
  },
  {
    "year": 2024,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Thailand",
    "valueUsd": 183327,
    "weightKg": 84027
  },
  {
    "year": 2024,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "France",
    "valueUsd": 162566,
    "weightKg": 74511
  },
  {
    "year": 2024,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Poland",
    "valueUsd": 60436,
    "weightKg": 27700
  },
  {
    "year": 2025,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "World",
    "valueUsd": 6747394,
    "weightKg": 3251756
  },
  {
    "year": 2025,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "China",
    "valueUsd": 6034721,
    "weightKg": 2908299
  },
  {
    "year": 2025,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "France",
    "valueUsd": 212931,
    "weightKg": 102618
  },
  {
    "year": 2025,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Thailand",
    "valueUsd": 212825,
    "weightKg": 102566
  },
  {
    "year": 2025,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Germany",
    "valueUsd": 81684,
    "weightKg": 39366
  },
  {
    "year": 2025,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Poland",
    "valueUsd": 51114,
    "weightKg": 24633
  },
  {
    "year": 2025,
    "hs": "2835.39",
    "product": "Other phosphates (incl. tech MKP)",
    "partner": "Belgium",
    "valueUsd": 36868,
    "weightKg": 17768
  },
  {
    "year": 2024,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "World",
    "valueUsd": 2545663127
  },
  {
    "year": 2024,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "Bangladesh",
    "valueUsd": 434551668
  },
  {
    "year": 2024,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "India",
    "valueUsd": 364803106
  },
  {
    "year": 2024,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "Vietnam",
    "valueUsd": 337891075
  },
  {
    "year": 2024,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "Pakistan",
    "valueUsd": 287675406
  },
  {
    "year": 2024,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "Thailand",
    "valueUsd": 260381852
  },
  {
    "year": 2024,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "Japan",
    "valueUsd": 167566827
  },
  {
    "year": 2024,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "Indonesia",
    "valueUsd": 101543970
  },
  {
    "year": 2024,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "New Zealand",
    "valueUsd": 81213392
  },
  {
    "year": 2024,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "Argentina",
    "valueUsd": 80503581
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "World",
    "valueUsd": 13339819
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "South Korea",
    "valueUsd": 4217845
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "India",
    "valueUsd": 2630876
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "Japan",
    "valueUsd": 1479008
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "Vietnam",
    "valueUsd": 823946
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "USA",
    "valueUsd": 617903
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "Poland",
    "valueUsd": 467650
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "Indonesia",
    "valueUsd": 347193
  },
  {
    "year": 2024,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "Iran",
    "valueUsd": 236321
  },
  {
    "year": 2025,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "World",
    "valueUsd": 2520302473
  },
  {
    "year": 2025,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "Bangladesh",
    "valueUsd": 621864000
  },
  {
    "year": 2025,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "India",
    "valueUsd": 355983312
  },
  {
    "year": 2025,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "Vietnam",
    "valueUsd": 256005826
  },
  {
    "year": 2025,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "Thailand",
    "valueUsd": 233004718
  },
  {
    "year": 2025,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "Pakistan",
    "valueUsd": 229868770
  },
  {
    "year": 2025,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "Japan",
    "valueUsd": 229847534
  },
  {
    "year": 2025,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "Nepal",
    "valueUsd": 115574600
  },
  {
    "year": 2025,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "New Zealand",
    "valueUsd": 99382061
  },
  {
    "year": 2025,
    "hs": "3105.30",
    "product": "China exports of MAP",
    "partner": "Indonesia",
    "valueUsd": 97341716
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "World",
    "valueUsd": 17399092
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "Pakistan",
    "valueUsd": 9790900
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "South Korea",
    "valueUsd": 2011400
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "Philippines",
    "valueUsd": 1639440
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "Japan",
    "valueUsd": 927125
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "UAE",
    "valueUsd": 236276
  },
  {
    "year": 2025,
    "hs": "3105.60",
    "product": "China exports of MKP",
    "partner": "USA",
    "valueUsd": 174171
  }
];

/** The workbook's own summary of the trade numbers (English + Arabic). */
export const EGYPT_TRADE_KEY_FINDINGS = {
  "english": "Egypt MAP imports (3105.30): 2023 $129k (100% China), 2024 $177k (Jordan 69% / China 31%), 2025 $139k (100% China). Egypt MKP (3105.60): $1.8-2.6M/y, Spain #1 (45-60%), China #2 (14-46%), Jordan, Germany, Italy, Saudi. Egypt other phosphates (2835.39 — includes technical MKP): $6.7-10.3M/y, CHINA DOMINANT (75-89%), Germany (Budenheim) #2, Belgium (Prayon) #3. China MKP exports to world: 2024 $13.3M, 2025 $17.4M (Pakistan $9.8M jump in 2025). Source: UN Comtrade, queried 23 Dec 2026.",
  "arabic": "واردات مصر من MAP: 2023 و2025 من الصين 100%. واردات MKP: إسبانيا أولًا ثم الصين. الفوسفات الأخرى (2835.39): الصين مهيمنة 75-89%، ثم ألمانيا (بودنهايم) وبلجيكا (برايون). صادرات الصين من MKP للعالم: 13.3 ثم 17.4 مليون دولار. المصدر: UN Comtrade بتاريخ 23 ديسمبر 2026."
};

/** Source-register links that are not attached to a company. */
export const SUPPLIER_DB_GENERAL_SOURCES = [
  {
    "region": "Egypt — مصر",
    "usedFor": "Egyptian MOA fertilizer registration committee records (MAP/MKP products, origins)",
    "url": "https://agricultureegypt.com/News/41449/"
  },
  {
    "region": "Egypt — مصر",
    "usedFor": "Egyptian MOA fertilizer registration committee records (MAP/MKP products, origins)",
    "url": "https://agricultureegypt.com/News/37211/"
  },
  {
    "region": "Trade data — بيانات تجارة",
    "usedFor": "UN Comtrade public API — Egypt imports HS 310530/310560/283539 and China exports (queried 23 Dec 2026)",
    "url": "https://comtradeapi.un.org/public/v1/preview/C/A/HS"
  }
];

/** Companies in the database grouped by the workbook's A/B/C class. */
export function companiesByDbClass(): { classification: string; companies: MapMkpCompany[] }[] {
  return ['A', 'B', 'C']
    .map((classification) => ({
      classification,
      companies: MAP_MKP_COMPANIES.filter((c) => c.classification === classification).sort(
        (a, b) => a.rank - b.rank
      ),
    }))
    .filter((g) => g.companies.length > 0);
}
