/**
 * @file src/services/carrier-service.ts
 * @description THE REINFORCED OPERATIONAL AUTHORITY SERVICE (SCR-041 - PHASE 1)
 * Protocol 16: Logic Only. Protocol 88: Resource Protection.
 * Handles scheduling validation, overlap detection, and deterministic pricing pulse.
 */

import { 
  collection, 
  query, 
  where, 
  getDocs, 
  limit, 
  type Firestore 
} from 'firebase/firestore';
import { addDays, isAfter } from 'date-fns';

export const CarrierService = {
  /**
   * [P88] التحقق من المدى الزمني للجدولة (حد أقصى 45 يوماً)
   */
  isScheduleWindowValid(date: Date): boolean {
    const maxDate = addDays(new Date(), 45);
    return !isAfter(date, maxDate);
  },

  /**
   * [P88] كاشف التداخل الزمني للناقل
   * يمنع إنشاء رحلة إذا كان لدى الناقل رحلة أخرى في نفس الوقت (+/- ساعتان احتياط)
   */
  async hasTemporalOverlap(db: Firestore, carrierId: string, departureDate: string, durationHours: number = 3): Promise<boolean> {
    const targetStart = new Date(departureDate);
    const targetEnd = new Date(targetStart.getTime() + (durationHours + 2) * 60 * 60 * 1000);

    const q = query(
      collection(db, 'trips'),
      where('carrierId', '==', carrierId),
      where('status', 'in', ['Planned', 'In-Transit']),
      limit(10) // حماية الموارد: فحص آخر 10 رحلات فقط
    );

    const snap = await getDocs(q);
    
    return snap.docs.some(doc => {
      const d = doc.data();
      const existingStart = new Date(d.departureDate);
      const existingDuration = d.estimatedDurationHours || 3;
      const existingEnd = new Date(existingStart.getTime() + (existingDuration + 2) * 60 * 60 * 1000);

      // تداخل حقيقي: إذا كان وقت البدء الجديد يقع ضمن نافذة رحلة موجودة، أو العكس
      return (targetStart >= existingStart && targetStart <= existingEnd) ||
             (existingStart >= targetStart && existingStart <= targetEnd);
    });
  },

  /**
   * [SSOT] مفاعل التسعير الحتمي
   * يشتق السعر بناءً على موازين القطاع الجغرافي
   */
  calculateDeterministicPrice(baseFare: number, perKmRate: number, distanceKm: number): number {
    const calculated = baseFare + (distanceKm * perKmRate);
    return Math.ceil(calculated); // تقريب السعر للأعلى لضمان النزاهة المالية
  }
};
