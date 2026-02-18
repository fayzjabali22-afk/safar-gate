'use client';

/**
 * @file src/lib/constants.ts
 * @description GEOGRAPHIC SSOT VAULT [STERILIZED CMD-327]
 * Order: Jordan > Lebanon > KSA > Syria > Iraq > GCC > Yemen > Iran > Turkey.
 * Final Sterilization: Atomic key matching for all geographic logic.
 */

export const CITIES: { [key: string]: { name: string; cities: string[] } } = {
  jordan: {
    name: 'الأردن',
    cities: ['amman', 'zarqa', 'irbid', 'aqaba', 'tafilah', 'maan', 'salt', 'karak', 'jerash', 'mafraq', 'ajloun', 'balqa', 'madaba']
  },
  lebanon: { name: 'لبنان', cities: ['beirut', 'tripoli', 'sidon'] },
  ksa: { name: 'السعودية', cities: ['riyadh', 'jeddah', 'dammam', 'mecca', 'medina', 'tabuk', 'hail'] },
  syria: { name: 'سوريا', cities: ['damascus', 'aleppo', 'homs', 'latakia', 'tartus', 'hama', 'daraa', 'suwayda'] },
  iraq: { name: 'العراق', cities: ['baghdad', 'basra', 'erbil', 'najaf', 'karbala', 'mosul'] },
  kuwait: { name: 'الكويت', cities: ['kuwait'] },
  bahrain: { name: 'البحرين', cities: ['manama'] },
  qatar: { name: 'قطر', cities: ['doha'] },
  uae: { name: 'الإمارات', cities: ['dubai', 'abudhabi', 'sharjah'] },
  oman: { name: 'عُمان', cities: ['muscat', 'salalah', 'sohar'] },
  yemen: { name: 'اليمن', cities: ['sanaa', 'aden', 'taiz'] },
  iran: { name: 'إيران', cities: ['tehran', 'mashhad', 'isfahan', 'shiraz'] },
  turkey: { name: 'تركيا', cities: ['istanbul', 'ankara', 'izmir', 'antalya'] },
};

const CITY_NAMES: { [key: string]: string } = {
  amman: 'عمّان', zarqa: 'الزرقاء', irbid: 'إربد', aqaba: 'العقبة', tafilah: 'الطفيلة', maan: 'معان', salt: 'السلط', karak: 'الكرك', jerash: 'جرش', mafraq: 'المفرق', ajloun: 'عجلون', balqa: 'البلقاء', madaba: 'مأدبا',
  beirut: 'بيروت', tripoli: 'طرابلس (لبنان)', sidon: 'صيدا',
  riyadh: 'الرياض', jeddah: 'جدة', dammam: 'الدمام', mecca: 'مكة المكرمة', medina: 'المدينة المنورة', tabuk: 'تبوك', hail: 'حائل',
  damascus: 'دمشق', aleppo: 'حلب', homs: 'حمص', latakia: 'اللاذقية', tartus: 'طرطوس', hama: 'حماة', daraa: 'درعا', suwayda: 'السويداء',
  baghdad: 'بغداد', basra: 'البصرة', erbil: 'أربيل', najaf: 'النجف', karbala: 'كربلاء', mosul: 'الموصل',
  kuwait: 'الكويت', manama: 'المنامة', doha: 'الدوحة', dubai: 'دبي', abudhabi: 'أبو ظبي', sharjah: 'الشارقة', muscat: 'مسقط', salalah: 'صلالة', sohar: 'صحار',
  sanaa: 'صنعاء', aden: 'عدن', taiz: 'تعز', tehran: 'طهران', mashhad: 'مشهد', isfahan: 'أصفهان', shiraz: 'شيراز',
  istanbul: 'إسطنبول', ankara: 'أنقرة', izmir: 'إزمير', antalya: 'أنطاليا',
};

/**
 * Returns the localized name of a city based on its atomic key.
 * Enforces low-case and trim to prevent duplicate entries.
 */
export function getCityName(cityKey: string): string {
  if (!cityKey) return 'غير محدد';
  const lowerKey = cityKey.toLowerCase().trim();
  return CITY_NAMES[lowerKey] || cityKey;
}
