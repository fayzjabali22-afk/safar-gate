'use client';

import { format as formatFns } from 'date-fns';
import { arSA } from 'date-fns/locale';

/**
 * @file src/lib/formatters.ts
 * @description SOVEREIGN ATOMIC ENGINE [CMD-322-ST]
 * Centralized SSOT factory for Dates, IDs, and User Identity.
 * This file is PROTECTED and serves as the single source of truth for formatting.
 */

export const formatDate = (date: Date | number | string, formatString: string = 'd MMMM yyyy'): string => {
  if (!date) return '';
  try {
    const dateObj = new Date(date);
    return formatFns(dateObj, formatString, { locale: arSA });
  } catch {
    return 'تاريخ غير صالح';
  }
};

export const combineDateAndTime = (date: Date, timeString: string): Date => {
    const [hours, minutes] = timeString.split(':');
    const newDate = new Date(date);
    newDate.setHours(parseInt(hours, 10));
    newDate.setMinutes(parseInt(minutes, 10));
    newDate.setSeconds(0, 0);
    return newDate;
};

/**
 * SOVEREIGN ID FORMATTERS (Atomic Derivation)
 * Protocol 88: Pure memory logic, zero DB overhead.
 */
export const formatTripId = (id?: string) => id ? `TRP-${id.slice(-6).toUpperCase()}` : '---';
export const formatBookingId = (id?: string) => id ? `BKG-${id.slice(-6).toUpperCase()}` : '---';
export const formatPaxIndex = (index: number) => (index + 1).toString().padStart(2, '0');

// [CMD-322] User Identity Encoders
export const formatCarrierId = (id?: string) => id ? `CR-${id.slice(-4).toUpperCase()}` : '---';
export const formatTravelerId = (id?: string) => id ? `TRV-${id.slice(-4).toUpperCase()}` : '---';
export const formatAdminId = (id?: string) => id ? `ADM-${id.slice(-4).toUpperCase()}` : '---';
