'use client';

/**
 * @file src/lib/constants.ts
 * @description SOVEREIGN-ORD-008
 * This file acts as the "Constants Vault". It is the single source of truth for
 * static data like city names to prevent data duplication and inconsistency across the application.
 */

// The unified and centralized cities object.
export const CITIES: { [key: string]: string } = {
    damascus: 'دمشق', 
    aleppo: 'حلب', 
    homs: 'حمص',
    amman: 'عمّان', 
    irbid: 'إربد', 
    zarqa: 'الزرقاء',
    riyadh: 'الرياض', 
    jeddah: 'جدة', 
    dammam: 'الدمام',
    cairo: 'القاهرة', 
    alexandria: 'الاسكندرية', 
    giza: 'الجيزة',
    dubai: 'دبي', 
    kuwait: 'الكويت'
};

/**
 * The unified function to get a city's display name from its key.
 * @param key The city key (e.g., "amman").
 * @returns The display name in Arabic (e.g., "عمّان") or the key itself if not found.
 */
export const getCityName = (key: string): string => {
    if (!key) return 'غير محدد';
    const lowerKey = key.toLowerCase();
    return CITIES[lowerKey] || key;
};
