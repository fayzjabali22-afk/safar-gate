/**
 * @file src/lib/constants.ts
 * @description THE SOVEREIGN DICTIONARY (SSOT) - V2.0 (REINFORCED - SCR-987)
 * [SCR-987]: Official Domain Enforcement & Protected Routes Manifest.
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

export const COUNTRY_CODE_MAP: Record<string, string> = Object.keys(SOVEREIGN_GEO_REGISTRY).reduce((acc, code) => {
  const key = SOVEREIGN_GEO_REGISTRY[code].name;
  acc[key] = code;
  return acc;
}, {} as Record<string, string>);
