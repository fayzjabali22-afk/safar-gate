/**
 * @file src/services/staff-service.ts
 * @description SOVEREIGN STAFF SERVICE (REINFORCED - SC-695 PHASE 3)
 * [SC-695]: Final SSOT alignment for Staff, Ledger and Timesheet operations.
 * Protocol 16: Sterilized and Atomic operations.
 * Protocol 30: Multi-collection synchronization via Cloud Functions.
 */
import { 
  collection, 
  getDocs, 
  query, 
  orderBy, 
  doc, 
  updateDoc,
  where,
  type Firestore 
} from 'firebase/firestore';
import { httpsCallable, type Functions } from 'firebase/functions';
import { type Staff } from '@/types/staff';
import { type StaffLedgerEntry, type StaffTimesheet } from '@/lib/data';

const REGISTRY_COLLECTION = 'staff_registry';
const USERS_COLLECTION = 'users';
const LEDGER_COLLECTION = 'staff_ledger';

export const StaffService = {
  /**
   * [Protocol 88] جلب القيد المدني الكامل (Manual Fetch).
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
   * [SSOT] جلب السجلات المالية لموظف محدد.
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
   * [SC-695] تسجيل ساعات الدوام عبر المحرك السحابي.
   */
  async logTimesheet(functions: Functions, data: { staffId: string, date: string, hours: number, task: string }) {
    const logFn = httpsCallable(functions, 'logStaffTimesheet');
    return logFn(data);
  },

  /**
   * [SC-695] طلب سلفة مالية عبر المحرك السحابي.
   */
  async requestAdvance(functions: Functions, data: { staffId: string, staffName: string, amount: number, description: string }) {
    const reqFn = httpsCallable(functions, 'requestStaffAdvance');
    return reqFn(data);
  },

  /**
   * [SC-695] اعتماد الاستحقاق (دوام أو سلفة) ومعالجة الموازين ذرياً.
   */
  async approveAccrual(functions: Functions, actionId: string, type: 'timesheet' | 'advance') {
    const approveFn = httpsCallable(functions, 'approveStaffAccrual');
    return approveFn({ actionId, type });
  },

  /**
   * تجميد الصلاحية اللحظي (Double Kill).
   */
  async toggleStaffStatus(db: Firestore, staff: Staff, currentStatus: boolean) {
    const registryRef = doc(db, REGISTRY_COLLECTION, staff.id);
    const update = {
      isActive: !currentStatus,
      updatedAt: new Date() // Simplified for service
    };

    await updateDoc(registryRef, update);

    if ((staff as any).authUid) {
        await updateDoc(doc(db, USERS_COLLECTION, (staff as any).authUid), {
            isDeactivated: !currentStatus,
            updatedAt: new Date()
        });
    }
  }
};
