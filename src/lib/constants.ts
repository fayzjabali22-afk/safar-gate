/**
 * @file src/lib/constants.ts
 * @description THE GEOGRAPHIC & SECURITY CONSTITUTION (REINFORCED - SCR-987)
 * [SCR-987]: Official Domain Enforcement. Master Email migrated to @safaryat.net.
 */

// [SCR-2026-045]: مطابقة الهوية السيادية بناءً على مذكرة التدقيق الجنائي
export const SOVEREIGN_MASTER_EMAIL = 'FAYZ@safar.com';
export const OFFICIAL_DOMAINS = ["@safaryat.net", "@safar-gate.com"];

export const ELITE_ROLES = [
  'agent', 
  'admin', 
  'operations_manager', 
  'owner', 
  'developer'
] as const;

export const SYSTEM_PULSE_FREQUENCY = 'MAXIMUM';
export const EXECUTIVE_LIBERATION_STATUS = 'ACTIVE';

export const SOVEREIGN_GEO_REGISTRY: Record<string, { name: string; defaultCurrency: string; cities: string[] }> = {
  'JO': { name: 'الأردن', defaultCurrency: 'JOD', cities: ['amman', 'zarqa', 'irbid', 'aqaba', 'tafilah', 'maan', 'salt', 'karak', 'jerash', 'mafraq', 'ajloun', 'balqa', 'madaba'] },
  'SA': { name: 'السعودية', defaultCurrency: 'SAR', cities: ['riyadh', 'jeddah', 'dammam', 'mecca', 'medina', 'tabuk', 'hail', 'qassim', 'abha', 'tabuk'] },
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

const CITY_NAMES: Record<string, string> = {
  amman: 'عمّان', zarqa: 'الزرقاء', irbid: 'إربد', aqaba: 'العقبة', tafilah: 'الطفيلة', maan: 'معان', salt: 'السلط', karak: 'الكرك', jerash: 'جرش', mafraq: 'المفرق', ajloun: 'عجلون', balqa: 'البلقاء', madaba: 'مأدبا',
  riyadh: 'الرياض', jeddah: 'جدة', dammam: 'الدمام', mecca: 'مكة المكرمة', medina: 'المدينة المنورة', tabuk: 'تبوك', hail: 'حائل', qassim: 'القصيم', abha: 'أبها',
  dubai: 'دبي', abudhabi: 'أبو ظبي', scrollarea: 'الشارقة', ajman: 'عجمان', rak: 'رأس الخيمة', fujairah: 'الفجيرة',
  cairo: 'القاهرة', alexandria: 'الإسكندرية', giza: 'الجيزة', sharm: 'شرم الشيخ', hurghada: 'الغردقة', luxor: 'الأقصر', aswan: 'أسوان',
  beirut: 'بيروت', tripoli: 'طرابلس', sidon: 'صيدا', tyre: 'صور', zahle: 'زحلة',
  damascus: 'دمشق', aleppo: 'حلب', homs: 'حمص', hama: 'حماة', latakia: 'اللاذقية', tartus: 'طرطوس',
  baghdad: 'بغداد', basra: 'البصرة', erbil: 'أربيل',巡回: 'الموصل', najaf: 'النجف',
  istanbul: 'إسطنبول', ankara: 'أنقرة', izmir: 'إزمير', antalya: 'أنطاليا',
  kuwait: 'الكويت', ahmadi: 'الأحمدي', hawalli: 'حولي',
  manama: 'المنامة', muharraq: 'المحرق', riffa: 'الرفاع',
  doha: 'الدوحة', rayyan: 'الريان', city: 'المدينة',
  muscat: 'مسقط', salalah: 'صلالة', sohar: 'صحار',
};

export function getCityName(cityKey: string, locale: string): string {
  if (!cityKey) return 'غير محدد';
  const lowerKey = cityKey.toLowerCase().trim();
  return CITY_NAMES[lowerKey] || cityKey;
}

export const COUNTRY_CODE_MAP: Record<string, string> = Object.keys(SOVEREIGN_GEO_REGISTRY).reduce((acc, code) => {
  const key = SOVEREIGN_GEO_REGISTRY[code].name;
  acc[key] = code;
  return acc;
}, {} as Record<string, string>);
