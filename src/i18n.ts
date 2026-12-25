/**
 * Lightweight Arabic / English UI localisation for Opsynta.
 *
 * Scope: the application chrome (navigation, HUD, panel headers/toolbars,
 * common actions and messages). Source research datasets and user records
 * stay verbatim in their original language - see the HONESTY RULE: never
 * translate or rewrite documented evidence when switching the UI language.
 *
 * Persistence: localStorage key `opsynta:lang`. Mirrors the store's
 * subscribe/getState pattern so any component can call `useLang()`.
 */

export type Lang = 'en' | 'ar';

const LANG_KEY = 'opsynta:lang';

export function getInitialLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

export function applyLang(lang: Lang): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }
}

export type UiKey = keyof typeof UI;

export const UI = {
  /* brand & navigation */
  brand: { en: 'ROUTER', ar: 'روتر' },
  brandTitle: { en: 'ROUTER — The Neutral Operating Network for Freight', ar: 'روتر — شبكة التشغيل المحايدة للشحن' },
  navGlobal: { en: 'Overview', ar: 'نظرة تشغيلية' },
  navRecords: { en: 'Requests', ar: 'الطلبات' },
  navRates: { en: 'Rates & quotes', ar: 'الأسعار والعروض' },
  navCompanies: { en: 'Partners & customers', ar: 'الشركاء والعملاء' },
  navFertilizer: { en: 'Fertilizer imports', ar: 'واردات الأسمدة' },
  navDispatch: { en: 'Dispatch', ar: 'الإرسال' },
  navShipments: { en: 'Shipments', ar: 'الشحنات' },
  navInput: { en: 'Add intelligence (text, link, PDF)', ar: 'إضافة معلومة (نص، رابط، PDF)' },
  navExport: { en: 'Export all records as JSON', ar: 'تصدير كل السجلات بصيغة JSON' },
  navImport: { en: 'Import records from an exported JSON file', ar: 'استيراد سجلات من ملف JSON' },
  backGlobal: { en: 'Back to the global view', ar: 'العودة للعرض العالمي' },

  /* header */
  globalView: { en: 'Overview', ar: 'النظرة التشغيلية' },
  crumbMap: { en: 'Operations', ar: 'العمليات' },
  crumbStatus: { en: 'Status', ar: 'الحالة' },
  liveStatus: { en: 'Live status', ar: 'الحالة المباشرة' },
  searchPlaceholder: { en: 'Search ports, records, companies…', ar: 'ابحث عن ميناء، سجل، شركة…' },
  searchAria: { en: 'Search ROUTER', ar: 'البحث في روتر' },
  clearSearch: { en: 'Clear search', ar: 'مسح البحث' },
  noSearchMatch: { en: 'No match for “{q}”.', ar: 'لا توجد نتائج لـ «{q}».' },
  focusingOn: { en: 'Focusing on', ar: 'التركيز على' },
  shipments: { en: 'Active shipments', ar: 'شحنات نشطة' },
  alerts: { en: 'Critical alerts', ar: 'تنبيهات حرجة' },
  premium: { en: 'PREMIUM', ar: 'بريميوم' },
  premiumHint: { en: 'ROUTER operations workspace — this prototype runs locally.', ar: 'مساحة عمليات روتر — هذه النسخة تعمل محليًا.' },
  operatorMenu: { en: 'Operator menu', ar: 'قائمة المشغّل' },
  opsTeam: { en: 'Ops Team', ar: 'فريق العمليات' },
  localOperator: { en: 'Local operator · offline data', ar: 'مشغّل محلي · بيانات دون اتصال' },
  recordsPanel: { en: 'Records panel', ar: 'لوحة السجلات' },
  addIntelligence: { en: 'Add intelligence', ar: 'إضافة معلومة' },
  soundLabel: { en: 'Sound', ar: 'الصوت' },
  soundOn: { en: 'on', ar: 'مفعّل' },
  soundOff: { en: 'off', ar: 'مكتوم' },
  exportData: { en: 'Export data (JSON)', ar: 'تصدير البيانات (JSON)' },
  importData: { en: 'Import data (JSON)', ar: 'استيراد البيانات (JSON)' },
  language: { en: 'Language', ar: 'اللغة' },
  switchToAr: { en: 'Switch to Arabic', ar: 'التبديل إلى العربية' },
  switchToEn: { en: 'Switch to English', ar: 'التبديل إلى الإنجليزية' },
  langNote: { en: 'UI language only — research data stays verbatim.', ar: 'لغة الواجهة فقط — بيانات الأبحاث تُحفظ كما هي.' },
  dataExported: { en: 'Data exported as JSON.', ar: 'تم تصدير البيانات بصيغة JSON.' },
  viewReset: { en: 'View reset to the global overview.', ar: 'تمت إعادة العرض إلى النظرة العالمية.' },

  /* search kinds */
  kindLocation: { en: 'Location', ar: 'موقع' },
  kindRecord: { en: 'Record', ar: 'سجل' },
  kindCompany: { en: 'Company', ar: 'شركة' },
  kindFertilizer: { en: 'Fertilizer', ar: 'أسمدة' },
  kindSupplier: { en: 'Supplier', ar: 'مورد' },
  noGlobalMatch: { en: 'No match in locations, records or research datasets.', ar: 'لا توجد نتيجة في المواقع أو السجلات أو بيانات الأبحاث.' },

  /* view controls & map chrome */
  theme: { en: 'Theme', ar: 'المظهر' },
  darkTheme: { en: 'Dark theme', ar: 'المظهر الداكن' },
  lightThemeUnavailable: { en: 'Light theme (not available in this build)', ar: 'المظهر الفاتح (غير متاح في هذه النسخة)' },
  projectionMode: { en: 'Projection mode', ar: 'وضع العرض' },
  globe3d: { en: '3D globe', ar: 'الكرة ثلاثية الأبعاد' },
  flat2d: { en: '2D flat map', ar: 'الخريطة المسطحة ثنائية الأبعاد' },
  mapCentre: { en: 'Map centre coordinates', ar: 'إحداثيات مركز الخريطة' },
  zoomIn: { en: 'Zoom in', ar: 'تكبير' },
  zoomOut: { en: 'Zoom out', ar: 'تصغير' },
  resetView: { en: 'Reset view', ar: 'إعادة ضبط العرض' },
  seaRoute: { en: 'Sea route', ar: 'مسار بحري' },
  airRoute: { en: 'Air route', ar: 'مسار جوي' },
  info: { en: 'Info', ar: 'معلومة' },
  demoData: { en: 'DEMO DATA — illustrative', ar: 'بيانات تجريبية — للإيضاح فقط' },
  shipmentsInWay: { en: 'Shipments in the way', ar: 'شحنات في الطريق' },
  totalRecords: { en: 'Total records', ar: 'إجمالي السجلات' },
  intelligence: { en: 'Intelligence', ar: 'المعلومات' },
  shareByCategory: { en: 'Share by category', ar: 'التوزيع حسب التصنيف' },
  noApprovedIntel: { en: 'No approved intelligence yet — add a record to populate the globe.', ar: 'لا توجد معلومات معتمدة بعد — أضف سجلًا لعرضه على الكرة.' },

  /* stat column */
  statTotal: { en: 'Total', ar: 'الإجمالي' },
  changeRange: { en: 'Change the reporting range', ar: 'تغيير نطاق التقرير' },
  onTheWay: { en: 'On the way', ar: 'في الطريق' },
  delivered: { en: 'Delivered', ar: 'تم التسليم' },
  waiting: { en: 'Waiting', ar: 'قيد الانتظار' },
  monthly: { en: 'Monthly', ar: 'شهري' },
  yearly: { en: 'Yearly', ar: 'سنوي' },
  comparedTo: { en: 'Compared to', ar: 'مقارنة بـ' },
  lastMonth: { en: 'last month', ar: 'الشهر الماضي' },
  lastYear: { en: 'last year', ar: 'العام الماضي' },

  /* command bar */
  commandPlaceholder: { en: 'Command the globe — e.g. “remove the Hormuz alert”', ar: 'أمر الكرة — مثلًا: «احذف تنبيه هرمز»' },
  whichRecord: { en: 'Which record do you mean?', ar: 'أي سجل تقصد؟' },
  runCommand: { en: 'RUN', ar: 'تنفيذ' },

  /* panels */
  ratesTitle: { en: 'Rates & quotes', ar: 'الأسعار والعروض' },
  ratesSub: { en: 'Comparable lane quotes from approved intelligence records', ar: 'عروض قابلة للمقارنة من السجلات المعتمدة' },
  ratesSearch: { en: 'Search provider, lane or rate…', ar: 'ابحث عن مورّد أو مسار أو سعر…' },
  allProviderTypes: { en: 'All provider types', ar: 'كل أنواع المورّدين' },
  comparableOnly: { en: 'Comparable lanes only', ar: 'المسارات القابلة للمقارنة فقط' },
  companiesTitle: { en: 'Partners & customers', ar: 'الشركاء والعملاء' },
  companiesSub: { en: 'Ranked by likelihood of working with AM — not by company size', ar: 'مرتّبة حسب احتمالية العمل مع AM — لا حسب حجم الشركة' },
  companiesSearch: { en: 'Search company, activity, location or contact…', ar: 'ابحث عن شركة أو نشاط أو موقع أو اتصال…' },
  allSections: { en: 'All sections', ar: 'كل الأقسام' },
  amAssessedOnly: { en: 'AM-assessed only', ar: 'المقيّمة من AM فقط' },
  fertilizerTitle: { en: 'Fertilizer imports', ar: 'واردات الأسمدة' },
  fertilizerSub: {
    en: 'Egypt fertilizer import map for AM Logistics: factories, suppliers, importing companies, origins and ports.',
    ar: 'خريطة واردات الأسمدة لمصر لصالح AM Logistics: مصانع، مورّدون، شركات استيراد، مناشئ وموانئ.',
  },
  fertilizerSearch: { en: 'Search company, product, location or evidence…', ar: 'ابحث عن شركة أو منتج أو موقع أو دليل…' },
  allGroups: { en: 'All company groups', ar: 'كل مجموعات الشركات' },
  allClasses: { en: 'All classes', ar: 'كل التصنيفات' },
  supplierDbSearch: { en: 'Search company, product, country, contact…', ar: 'ابحث عن شركة أو منتج أو دولة أو اتصال…' },
  closePanel: { en: 'Close', ar: 'إغلاق' },

  /* records panel */
  recordsTitle: { en: 'Requests & records', ar: 'الطلبات والسجلات' },
  closeRecords: { en: 'Close records', ar: 'إغلاق السجلات' },
  restoreDemo: { en: 'RESTORE DEMO', ar: 'استعادة البيانات التجريبية' },
  clearAll: { en: 'CLEAR ALL', ar: 'مسح الكل' },
  filterAll: { en: 'All', ar: 'الكل' },
  filterApproved: { en: 'Approved', ar: 'معتمد' },
  filterPending: { en: 'Pending', ar: 'قيد المراجعة' },
  filterNeedsLocation: { en: 'Needs location', ar: 'يحتاج موقعًا' },
  filterNeedsInfo: { en: 'Needs info', ar: 'يحتاج بيانات' },
  filterArchived: { en: 'Archived', ar: 'مؤرشف' },
  filterRejected: { en: 'Rejected', ar: 'مرفوض' },
  filterDemo: { en: 'Demo data', ar: 'بيانات تجريبية' },

  /* ROUTER operations panel */
  routerTitle: { en: 'ROUTER Operations', ar: 'عمليات روتر' },
  routerPrototypeNote: {
    en: 'Prototype — illustrative demo data stored locally in this browser only. Server-side access control is required before real shipment data.',
    ar: 'نسخة تجريبية — بيانات توضيحية محفوظة محليًا في هذا المتصفح فقط. التحكم في الوصول من الخادم مطلوب قبل أي بيانات شحنات حقيقية.',
  },
  routerResetDemo: { en: 'Reset ROUTER demo data', ar: 'إعادة تعيين بيانات روتر التجريبية' },
  qualify: { en: 'Qualify', ar: 'تأهيل' },
  requestInfo: { en: 'Request information', ar: 'طلب معلومات' },
  createShipment: { en: 'Create shipment', ar: 'إنشاء شحنة' },
  selectPartners: { en: 'Select partners manually — only selected partners receive an invitation', ar: 'اختر الشركاء يدويًا — المدعوون هم المختارون فقط' },
  legScope: { en: 'Leg / scope', ar: 'الرجل / النطاق' },
  assignmentReason: { en: 'Assignment reason', ar: 'سبب الاختيار' },
  responseDeadline: { en: 'Response deadline', ar: 'مهلة الرد' },
  createInvitations: { en: 'Create invitation(s)', ar: 'إنشاء دعوة (دعوات)' },
  recordResponse: { en: 'Record partner response (prototype)', ar: 'تسجيل رد الشريك (تجريبي)' },
  acceptAssess: { en: 'Accept to assess', ar: 'قبول للتقييم' },
  decline: { en: 'Decline', ar: 'رفض' },
  clarify: { en: 'Request clarification', ar: 'طلب توضيح' },
  submitOffer: { en: 'Submit offer', ar: 'تقديم عرض' },
  offerAmount: { en: 'Amount', ar: 'المبلغ' },
  offerValidity: { en: 'Validity', ar: 'الصلاحية' },
  openRoom: { en: 'Open Shipment Room', ar: 'فتح غرفة الشحنة' },
  backToShipments: { en: 'Back to shipments', ar: 'الرجوع للشحنات' },
  internalNote: { en: 'Internal (ROUTER staff only)', ar: 'داخلي (فريق روتر فقط)' },
  participantsVisible: { en: 'Visible to participants', ar: 'ظاهر للمشاركين' },
  addMessage: { en: 'Add message', ar: 'إضافة رسالة' },
  messageBody: { en: 'Write a message…', ar: 'اكتب رسالة…' },
  addDocument: { en: 'Add document name (metadata only)', ar: 'إضافة اسم مستند (بيانات وصفية فقط)' },
  documentName: { en: 'e.g. Booking confirmation.pdf', ar: 'مثال: تأكيد الحجز.pdf' },
  confirmLeg: { en: 'Confirm leg', ar: 'تأكيد الرجل' },
  startLeg: { en: 'Start leg', ar: 'بدء الرجل' },
  completeLeg: { en: 'Complete leg', ar: 'إكمال الرجل' },
  markAtRisk: { en: 'Mark at risk', ar: 'تعليم كمخاطر' },
  partnerCoverage: { en: 'Partner coverage', ar: 'تغطية الشركاء' },
  onGlobeMatched: { en: 'On globe (exact match)', ar: 'على الكرة (مطابقة دقيقة)' },
  noGlobeMatch: { en: 'No exact gazetteer match', ar: 'لا توجد مطابقة دقيقة' },
  roomInternal: { en: 'Internal', ar: 'داخلي' },
  roomParticipants: { en: 'Participants', ar: 'المشاركون' },
  markTaskDone: { en: 'Mark done', ar: 'تعليم كمكتمل' },
  newRequest: { en: 'New shipment request', ar: 'طلب شحن جديد' },
  customerName: { en: 'Customer name', ar: 'اسم العميل' },
  originLabel: { en: 'Origin', ar: 'المنشأ' },
  destinationLabel: { en: 'Destination', ar: 'الوجهة' },
  cargoLabel: { en: 'Cargo', ar: 'البضاعة' },
  equipmentLabel: { en: 'Equipment (optional)', ar: 'المعدات (اختياري)' },
  serviceScopeLabel: { en: 'Service scope', ar: 'نطاق الخدمة' },
  createRequestBtn: { en: 'Submit request to ROUTER', ar: 'تقديم الطلب إلى روتر' },
  requestCreated: { en: 'Request submitted to ROUTER.', ar: 'تم تقديم الطلب إلى روتر.' },
  requestIncomplete: { en: 'Fill customer, origin, destination and cargo first.', ar: 'املأ العميل والمنشأ والوجهة والبضاعة أولًا.' },

  /* quick input */
  addIntelTitle: { en: 'Add intelligence', ar: 'إضافة معلومة' },
  addIntelFab: { en: 'ADD INTELLIGENCE', ar: 'إضافة معلومة' },
  showHide: { en: 'HIDE', ar: 'إخفاء' },
} as const;

let current: Lang = getInitialLang();
const listeners = new Set<() => void>();
applyLang(current);

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  if (current === lang) return;
  current = lang;
  applyLang(lang);
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* storage unavailable - keep in memory */
  }
  listeners.forEach((fn) => fn());
}

export function toggleLang(): Lang {
  const next: Lang = current === 'en' ? 'ar' : 'en';
  setLang(next);
  return next;
}

export function subscribeLang(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Translate a UI key into the active language, with optional {var} substitution. */
export function t(key: UiKey, vars?: Record<string, string | number>): string {
  let s: string = UI[key][current];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  }
  return s;
}
