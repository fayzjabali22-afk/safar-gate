/**
 * @file src/services/carrier-service.ts
 * @description THE REINFORCED OPERATIONAL AUTHORITY SERVICE (SCR-044 - STAGE 1)
 * [SCR-044]: إنفاذ المدى الزمني (45 يوماً) ومنع التداخل الميداني (قاعدة الرحلة الواحدة).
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
   * [SCR-044] التحقق من المدى الزمني للجدولة (حد أقصى 45 يوماً من الآن)
   */
  isScheduleWindowValid(date: Date): boolean {
    const maxDate = addDays(new Date(), 45);
    return !isAfter(date, maxDate);
  },

  /**
   * [SCR-044] كاشف التداخل الزمني (قاعدة الرحلة الواحدة - المادة 3/1)
   * يفحص وجود أي رحلة نشطة في نافذة زمنية لمنع تشتت أصول الناقل.
   * النافذة = وقت الانطلاق + مدة الرحلة + ساعتان احتياط.
   */
  async hasTemporalOverlap(db: Firestore, carrierId: string, departureDate: string, durationHours: number = 3): Promise<boolean> {
    const targetStart = new Date(departureDate);
    const targetEnd = new Date(targetStart.getTime() + (durationHours + 2) * 60 * 60 * 1000);

    const q = query(
      collection(db, 'trips'),
      where('carrierId', '==', carrierId),
      where('status', 'in', ['Planned', 'In-Transit']),
      limit(10)
    );

    const snap = await getDocs(q);
    
    return snap.docs.some(doc => {
      const d = doc.data();
      const existingStart = new Date(d.departureDate);
      const existingDuration = d.estimatedDurationHours || 3;
      const existingEnd = new Date(existingStart.getTime() + (existingDuration + 2) * 60 * 60 * 1000);

      // فحص التقاطع الزمني
      return (targetStart >= existingStart && targetStart <= existingEnd) ||
             (existingStart >= targetStart && existingStart <= targetEnd);
    });
  }
};
