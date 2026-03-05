/**
 * @file src/services/staff-service.ts
 * @description SOVEREIGN STAFF SERVICE (REINFORCED - SC-669)
 * [SC-669]: Added Ledger and Timesheet management protocols.
 * Protocol 16: Sterilized and Atomic operations.
 * Protocol 30: Multi-collection synchronization.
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
  where,
  type Firestore 
} from 'firebase/firestore';
import { type Staff } from '@/types/staff';
import { type StaffLedgerEntry, type StaffTimesheet } from '@/lib/data';

const REGISTRY_COLLECTION = 'staff_registry';
const USERS_COLLECTION = 'users';
const LEDGER_COLLECTION = 'staff_ledger';
const TIMESHEET_COLLECTION = 'staff_timesheets';

export const StaffService = {
  /**
   * تجنيد موظف جديد وحفظه في السجل المدني وسجل المستخدمين.
   */
  async recruitStaff(db: Firestore, staffData: Omit<Staff, 'id' | 'createdAt'>, adminEmail: string, authUid: string) {
    const payload = {
      ...staffData,
      createdBy: adminEmail,
      createdAt: serverTimestamp(),
      isActive: true,
      role: staffData.role || 'support', 
    };
    
    // 1. Writing to Registry (HR Record)
    const registryRef = await addDoc(collection(db, REGISTRY_COLLECTION), { ...payload, authUid });

    // 2. Writing to Users (Auth Mirror)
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
   * جلب القيد المدني الكامل.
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
   * [SC-669]: جلب السجلات المالية لموظف محدد.
   */
  async getStaffLedger(db: Firestore, staffId: string) {
    const q = query(
        collection(db, LEDGER_COLLECTION),
        where('staffId', '==', staffId),
        orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() })) as StaffLedgerEntry[];
  },

  /**
   * [SC-669]: توثيق ساعات دوام جديدة.
   */
  async logWorkHours(db: Firestore, entry: Omit<StaffTimesheet, 'id' | 'createdAt'>) {
    return addDoc(collection(db, TIMESHEET_COLLECTION), {
        ...entry,
        createdAt: serverTimestamp(),
        status: 'pending'
    });
  },

  /**
   * تجميد الصلاحية اللحظي (Double Kill).
   */
  async toggleStaffStatus(db: Firestore, staff: Staff, currentStatus: boolean) {
    const registryRef = doc(db, REGISTRY_COLLECTION, staff.id);
    const update = {
      isActive: !currentStatus,
      updatedAt: serverTimestamp()
    };

    // Kill in Registry
    await updateDoc(registryRef, update);

    // Kill in System Users
    if ((staff as any).authUid) {
        await updateDoc(doc(db, USERS_COLLECTION, (staff as any).authUid), {
            isDeactivated: !currentStatus,
            updatedAt: serverTimestamp()
        });
    }
  }
};
