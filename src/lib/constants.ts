'use client';

/**
 * @file src/lib/constants.ts
 * @description SOVEREIGN-ORD-008-V2
 * This file acts as the "Constants Vault". It is the single source of truth for
 * static data like city names to prevent data duplication and inconsistency across the application.
 */

// The unified and centralized cities object (Expanded Geographic Coverage).
export const CITIES: { [key: string]: string } = {
    // --- بلاد الشام ---
    damascus: 'دمشق', 
    aleppo: 'حلب', 
    homs: 'حمص',
    latakia: 'اللاذقية',
    tartus: 'طرطوس',
    amman: 'عمّان', 
    irbid: 'إربد', 
    zarqa: 'الزرقاء',
    aqaba: 'العقبة',
    beirut: 'بيروت',
    tripoli: 'طرابلس (لبنان)',
    sidon: 'صيدا',
    
    // --- العراق ---
    baghdad: 'بغداد',
    basra: 'البصرة',
    erbil: 'أربيل',
    najaf: 'النجف',
    karbala: 'كربلاء',
    mosul: 'الموصل',

    // --- دول الخليج العربي ---
    riyadh: 'الرياض', 
    jeddah: 'جدة', 
    dammam: 'الدمام',
    mecca: 'مكة المكرمة',
    medina: 'المدينة المنورة',
    kuwait: 'الكويت',
    manama: 'المنامة',
    doha: 'الدوحة',
    dubai: 'دبي', 
    abudhabi: 'أبو ظبي',
    sharjah: 'الشارقة',
    muscat: 'مسقط',
    salalah: 'صلالة',
    sohar: 'صحار',

    // --- اليمن ---
    sanaa: 'صنعاء',
    aden: 'عدن',
    taiz: 'تعز',

    // --- مصر ---
    cairo: 'القاهرة', 
    alexandria: 'الاسكندرية', 
    giza: 'الجيزة',
    sharm: 'شرم الشيخ',

    // --- الجوار الإقليمي (تركيا وإيران) ---
    istanbul: 'إسطنبول',
    ankara: 'أنقرة',
    izmir: 'إزمير',
    antalya: 'أنطاليا',
    tehran: 'طهران',
    mashhad: 'مشهد',
    isfahan: 'أصفهان',
    shiraz: 'شيراز'
};

/**
 * The unified function to get a city's display name from its key.
 * @param key The city key (e.g., "amman").
 * @returns The display name in Arabic (e.g., "عمّان") or the key itself if not found.
 */
export const getCityName = (key: string): string => {
    if (!key) return 'غير محدد';
    const lowerKey = key.toLowerCase().trim();
    return CITIES[lowerKey] || key;
};
