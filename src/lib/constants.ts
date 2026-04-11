/**
 * @file src/lib/constants.ts
 * @description THE SOVEREIGN DICTIONARY (SSOT) - V2.1 (REINFORCED - SCR-056)
 * [SCR-056]: Injected getCityName to resolve staff recruitment crashes.
 */

export const SOVEREIGN_MASTER_EMAIL = "FAYZ@safar.com";

export const OFFICIAL_DOMAINS = ["@safaryat.net", "@safar-gate.com"];

export const ELITE_ROLES = [
  'agent', 
  'admin', 
  'operations_manager', 
  'owner', 
  'developer'
] as const;

export const PROTECTED_ROUTES = [
  '/carrier', 
  '/dashboard', 
  '/history', 
  '/chats', 
  '/profile', 
  '/agent',
  '/admin'
];

export const SYSTEM_PULSE_FREQUENCY = 'MAXIMUM';
export const EXECUTIVE_LIBERATION_STATUS = 'ACTIVE';

export const SOVEREIGN_GEO_REGISTRY: Record<string, { name: string; defaultCurrency: string; cities: string[] }> = {
  'JO': { name: 'الأردن', defaultCurrency: 'JOD', cities: ['amman', 'zarqa', 'irbid', 'aqaba', 'tafilah', 'maan', 'salt', 'karak', 'jerash', 'mafraq', 'ajloun', 'balqa', 'madaba'] },
  'SA': { name: 'السعودية', defaultCurrency: 'SAR', cities: ['riyadh', 'jeddah', 'dammam', 'mecca', 'medina', 'tabuk', 'hail', 'qassim', 'abha'] },
  'AE': { name: 'الإمارات', defaultCurrency: 'AED', cities: ['dubai', 'abudhabi', 'sharjah', 'ajman', 'rak', 'fujairah'] },
  'EG': { name: 'مصر', defaultCurrency: 'EGP', cities: ['cairo', 'alexandria', 'giza', 'sharm', 'hurghada', 'luxor', 'aswan'] },
  'LB': { name: 'لبنان', defaultCurrency: 'USD', cities: ['beirut', 'tripoli', 'sidon', 'tyre', 'zahle'] },
  'SY': { name: 'سوريا', defaultCurrency: 'USD', cities: ['damascus', 'aleppo', 'homs', 'hama', 'latakia', 'tartus'] },
  'BH': { name: 'البحرين', defaultCurrency: 'BHD', cities: ['manama', 'muharraq', 'riffa'] },
  'QA': { name: 'قطر', defaultCurrency: 'QAR', cities: ['doha', 'rayyan', 'wakrah'] },
  'KW': { name: 'الكويت', defaultCurrency: 'KWD', cities: ['kuwait', 'ahmadi', 'hawalli'] },
  'OM': { name: 'عُمان', defaultCurrency: 'OMR', cities: ['muscat', 'salalah', 'sohar'] },
  'IQ': { name: 'العراق', defaultCurrency: 'USD', cities: ['baghdad', 'basra', 'erbil', 'mosul', 'najaf'] },
  'TR': { name: 'تركيا', defaultCurrency: 'TRY', cities: ['istanbul', 'ankara', 'izmir', 'antalya'] },
};

/**
 * @function getCityName
 * [SCR-056] THE SOVEREIGN TRANSLATOR: Maps city keys to human-readable names.
 */
export const getCityName = (cityKey: string, locale: string = 'ar') => {
  const translations: Record<string, Record<string, string>> = {
    // Jordan
    amman: { ar: 'عمان', en: 'Amman' },
    zarqa: { ar: 'الزرقاء', en: 'Zarqa' },
    irbid: { ar: 'إربد', en: 'Irbid' },
    aqaba: { ar: 'العقبة', en: 'Aqaba' },
    tafilah: { ar: 'الطفيلة', en: 'Tafilah' },
    maan: { ar: 'معان', en: 'Ma\'an' },
    salt: { ar: 'السلط', en: 'Salt' },
    karak: { ar: 'الكرك', en: 'Karak' },
    jerash: { ar: 'جرش', en: 'Jerash' },
    mafraq: { ar: 'المفرق', en: 'Mafraq' },
    ajloun: { ar: 'عجلون', en: 'Ajloun' },
    balqa: { ar: 'البلقاء', en: 'Balqa' },
    madaba: { ar: 'مادبا', en: 'Madaba' },
    // Saudi
    riyadh: { ar: 'الرياض', en: 'Riyadh' },
    jeddah: { ar: 'جدة', en: 'Jeddah' },
    dammam: { ar: 'الدمام', en: 'Dammam' },
    mecca: { ar: 'مكة المكرمة', en: 'Mecca' },
    medina: { ar: 'المدينة المنورة', en: 'Medina' },
    tabuk: { ar: 'تبوك', en: 'Tabuk' },
    hail: { ar: 'حائل', en: 'Hail' },
    qassim: { ar: 'القصيم', en: 'Qassim' },
    abha: { ar: 'أبها', en: 'Abha' },
    // Emirates
    dubai: { ar: 'دبي', en: 'Dubai' },
    abudhabi: { ar: 'أبو ظبي', en: 'Abu Dhabi' },
    sharjah: { ar: 'الشارقة', en: 'Sharjah' },
    ajman: { ar: 'عجمان', en: 'Ajman' },
    rak: { ar: 'رأس الخيمة', en: 'Ras Al Khaimah' },
    fujairah: { ar: 'الفجيرة', en: 'Fujairah' },
    // Egypt
    cairo: { ar: 'القاهرة', en: 'Cairo' },
    alexandria: { ar: 'الإسكندرية', en: 'Alexandria' },
    giza: { ar: 'الجيزة', en: 'Giza' },
    sharm: { ar: 'شرم الشيخ', en: 'Sharm El Sheikh' },
    hurghada: { ar: 'الغردقة', en: 'Hurghada' },
    luxor: { ar: 'الأقصر', en: 'Luxor' },
    aswan: { ar: 'أسوان', en: 'Aswan' },
    // Iraq
    baghdad: { ar: 'بغداد', en: 'Baghdad' },
    basra: { ar: 'البصرة', en: 'Basra' },
    erbil: { ar: 'أربيل', en: 'Erbil' },
    mosul: { ar: 'الموصل', en: 'Mosul' },
    najaf: { ar: 'النجف', en: 'Najaf' },
  };

  const key = cityKey?.toLowerCase();
  const lang = locale === 'ar' ? 'ar' : 'en';
  return translations[key]?.[lang] || cityKey;
};

export const COUNTRY_CODE_MAP: Record<string, string> = Object.keys(SOVEREIGN_GEO_REGISTRY).reduce((acc, code) => {
  const key = SOVEREIGN_GEO_REGISTRY[code].name;
  acc[key] = code;
  return acc;
}, {} as Record<string, string>);
