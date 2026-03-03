/**
 * @file src/services/staff-service.ts
 * @description SOVEREIGN STAFF SERVICE (SSOT)
 * Protocol 88: Optimized Firestore interaction.
 * Protocol 30: Backend-First Logic.
 */
import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  orderBy, 
  serverTimestamp, 
  doc, 
  updateDoc,
  type Firestore 
} from 'firebase/firestore';
import { type Staff } from '@/types/staff';

const COLLECTION_NAME = 'staff_registry';

export const StaffService = {
  /**
   * تجنيد موظف جديد وحفظه في السجل المدني السحابي.
   */
  async recruitStaff(db: Firestore, staffData: Omit<Staff, 'id' | 'createdAt'>, adminEmail: string) {
    const payload = {
      ...staffData,
      createdBy: adminEmail,
      createdAt: serverTimestamp(),
      isActive: true,
      role: 'support', 
    };
    
    const docRef = await addDoc(collection(db, COLLECTION_NAME), payload);
    return docRef.id;
  },

  /**
   * جلب القائمة الكاملة للكوادر (قراءة واحدة محسنة).
   */
  async getRegistry(db: Firestore) {
    const q = query(collection(db, COLLECTION_NAME), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Staff[];
  },

  /**
   * تجميد أو تفعيل كادر (Security Override).
   */
  async toggleStaffStatus(db: Firestore, staffId: string, currentStatus: boolean) {
    const staffRef = doc(db, COLLECTION_NAME, staffId);
    await updateDoc(staffRef, {
      isActive: !currentStatus,
      updatedAt: serverTimestamp()
    });
  }
};
