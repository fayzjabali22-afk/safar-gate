/**
 * @file src/services/carrier-service.ts
 * @description THE REINFORCED OPERATIONAL AUTHORITY SERVICE (SCR-042 - CONSTITUTIONAL ALIGNMENT)
 * [SCR-042]: تصحيح دستوري - بتر مفاعل التسعير الحتمي، والحفاظ على النزاهة الزمنية (المادة 3/1).
 * Protocol 16: Logic Only. Protocol 88: Resource Protection.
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
   * [P88] كاشف التداخل الزمني للناقل (المادة 3/1 - قاعدة الرحلة الواحدة)
   * يمنع إنشاء رحلة إذا كان لدى الناقل رحلة أخرى في نفس الوقت لضمان الجودة والتركيز.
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

      return (targetStart >= existingStart && targetStart <= existingEnd) ||
             (existingStart >= targetStart && existingStart <= targetEnd);
    });
  }
};
