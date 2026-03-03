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
  setDoc,
  type Firestore 
} from 'firebase/firestore';
import { type Staff } from '@/types/staff';

const REGISTRY_COLLECTION = 'staff_registry';
const USERS_COLLECTION = 'users';

export const StaffService = {
  /**
   * تجنيد موظف جديد وحفظه في السجل المدني (Registry) وسجل المستخدمين (System Users).
   * يتم استخدامه لضمان "الربط المتبادل" بين الصلاحيات والقدرة على الدخول.
   */
  async recruitStaff(db: Firestore, staffData: Omit<Staff, 'id' | 'createdAt'>, adminEmail: string, authUid: string) {
    const payload = {
      ...staffData,
      createdBy: adminEmail,
      createdAt: serverTimestamp(),
      isActive: true,
      // الـ role هنا هو الرتبة في Middleware
      role: staffData.role || 'support', 
    };
    
    // 1. حفظ القيد المدني في السجل الخاص
    const registryRef = await addDoc(collection(db, REGISTRY_COLLECTION), { ...payload, authUid });

    // 2. [الربط المتبادل]: تحديث سجل المستخدمين العام لتمكين الدخول والتعرف على الرتبة
    await setDoc(doc(db, USERS_COLLECTION, authUid), {
      firstName: staffData.fullName.split(' ')[0],
      lastName: staffData.fullName.split(' ').slice(1).join(' ') || '',
      email: staffData.email,
      role: payload.role,
      isAdmin: true,
      isActive: true,
      updatedAt: serverTimestamp(),
      staffRegistryId: registryRef.id
    }, { merge: true });

    return registryRef.id;
  },

  /**
   * جلب القائمة الكاملة للكوادر (قراءة واحدة محسنة).
   */
  async getRegistry(db: Firestore) {
    const q = query(collection(db, REGISTRY_COLLECTION), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Staff[];
  },

  /**
   * تجميد أو تفعيل كادر (Security Override).
   * يؤثر على السجل المدني وسجل المستخدمين معاً لضمان الإعدام اللحظي للصلاحية.
   */
  async toggleStaffStatus(db: Firestore, staff: Staff, currentStatus: boolean) {
    const registryRef = doc(db, REGISTRY_COLLECTION, staff.id);
    const update = {
      isActive: !currentStatus,
      updatedAt: serverTimestamp()
    };

    // 1. تحديث القيد المدني
    await updateDoc(registryRef, update);

    // 2. تحديث سجل المستخدم العام (لو وجد authUid)
    if ((staff as any).authUid) {
        await updateDoc(doc(db, USERS_COLLECTION, (staff as any).authUid), {
            isDeactivated: !currentStatus,
            updatedAt: serverTimestamp()
        });
    }
  }
};
