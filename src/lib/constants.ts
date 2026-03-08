'use client';

/**
 * @file src/lib/constants.ts
 * @description THE GEOGRAPHIC CONSTITUTION (STERILIZED - SC-805)
 * [SC-805]: Consolidated all Geo-data into SOVEREIGN_GEO_REGISTRY.
 * Enforces SSOT for countries, cities, and default currencies.
 */

export const SOVEREIGN_GEO_REGISTRY: Record<string, { name: string; defaultCurrency: string; cities: string[] }> = {
  'JO': { name: 'الأردن', defaultCurrency: 'JOD', cities: ['amman', 'zarqa', 'irbid', 'aqaba', 'tafilah', 'maan', 'salt', 'karak', 'jerash', 'mafraq', 'ajloun', 'balqa', 'madaba'] },
  'SA': { name: 'السعودية', defaultCurrency: 'SAR', cities: ['riyadh', 'jeddah', 'dammam', 'mecca', 'medina', 'tabuk', 'hail'] },
  'AE': { name: 'الإمارات', defaultCurrency: 'AED', cities: ['dubai', 'abudhabi', 'sharjah'] },
  'EG': { name: 'مصر', defaultCurrency: 'EGP', cities: ['cairo', 'alexandria', 'giza', 'sharm', 'hurghada'] },
  'LB': { name: 'لبنان', defaultCurrency: 'USD', cities: ['beirut', 'tripoli', 'sidon'] },
  'SY': { name: 'سوريا', defaultCurrency: 'USD', cities: ['damascus', 'aleppo', 'homs', 'latakia', 'tartus'] },
  'BH': { name: 'البحرين', defaultCurrency: 'BHD', cities: ['manama'] },
  'QA': { name: 'قطر', defaultCurrency: 'QAR', cities: ['doha'] },
  'KW': { name: 'الكويت', defaultCurrency: 'KWD', cities: ['kuwait'] },
  'OM': { name: 'عُمان', defaultCurrency: 'OMR', cities: ['muscat', 'salalah'] },
  'IQ': { name: 'العراق', defaultCurrency: 'USD', cities: ['baghdad', 'basra', 'erbil'] },
  'TR': { name: 'تركيا', defaultCurrency: 'TRY', cities: ['istanbul', 'ankara', 'izmir'] },
};

// Internal mapping for UI labels (Legacy support & Translation bridge)
const CITY_NAMES: Record<string, string> = {
  amman: 'عمّان', zarqa: 'الزرقاء', irbid: 'إربد', aqaba: 'العقبة', tafilah: 'الطفيلة', maan: 'معان', salt: 'السلط', karak: 'الكرك', jerash: 'جرش', mafraq: 'المفرق', ajloun: 'عجلون', balqa: 'البلقاء', madaba: 'مأدبا',
  riyadh: 'الرياض', jeddah: 'جدة', dammam: 'الدمام', mecca: 'مكة المكرمة', medina: 'المدينة المنورة', tabuk: 'تبوك', hail: 'حائل',
  dubai: 'دبي', abudhabi: 'أبو ظبي', sharjah: 'الشارقة',
  cairo: 'القاهرة', alexandria: 'الإسكندرية', giza: 'الجيزة', sharm: 'شرم الشيخ', hurghada: 'الغردقة',
  beirut: 'بيروت', tripoli: 'طرابلس', sidon: 'صيدا',
  damascus: 'دمشق', aleppo: 'حلب', homs: 'حمص', latakia: 'اللاذقية', tartus: 'طرطوس',
  baghdad: 'بغداد', basra: 'البصرة', erbil: 'أربيل',
  istanbul: 'إسطنبول', ankara: 'أنقرة', izmir: 'إزمير',
  kuwait: 'الكويت', manama: 'المنامة', doha: 'الدوحة', muscat: 'مسقط', salalah: 'صلالة',
};

export const COUNTRY_CODE_MAP: Record<string, string> = Object.keys(SOVEREIGN_GEO_REGISTRY).reduce((acc, code) => {
  const key = SOVEREIGN_GEO_REGISTRY[code].name;
  acc[key] = code;
  return acc;
}, {} as Record<string, string>);

export function getCityName(cityKey: string, locale: string): string {
  if (!cityKey) return 'غير محدد';
  const lowerKey = cityKey.toLowerCase().trim();
  return CITY_NAMES[lowerKey] || cityKey;
}
