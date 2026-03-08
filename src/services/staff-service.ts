/**
 * @file src/services/staff-service.ts
 * @description SOVEREIGN STAFF SERVICE (DIAMOND STERILIZED - SC-806 V3.2)
 * [SC-806 V3.2]: Consolidating registry queries for the Golden Record.
 * Protocol 16: Sterilized and Atomic operations.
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

/**
 * Pure Service Layer: Loose Coupling Enforcement.
 */
export const StaffService = {
  /**
   * [Protocol 88] Returns the base registry query.
   */
  getRegistryQuery(db: Firestore) {
    return query(collection(db, REGISTRY_COLLECTION), orderBy('createdAt', 'desc'));
  },

  /**
   * [Protocol 88] Fetch full civil registry (Manual Pulse).
   */
  async getRegistry(db: Firestore) {
    const q = this.getRegistryQuery(db);
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Staff[];
  },

  /**
   * [SSOT] Fetch individual staff financial history.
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
   * [SC-695] Log working hours via Sovereign Artery.
   */
  async logTimesheet(functions: Functions, data: { staffId: string, date: string, hours: number, task: string }) {
    const logFn = httpsCallable(functions, 'logStaffTimesheet');
    return logFn(data);
  },

  /**
   * [SC-695] Request financial advance via Sovereign Artery.
   */
  async requestAdvance(functions: Functions, data: { staffId: string, staffName: string, amount: number, description: string }) {
    const reqFn = httpsCallable(functions, 'requestStaffAdvance');
    return reqFn(data);
  },

  /**
   * [SC-695] ATOMIC ENFORCEMENT: Approves accrual and hits the Central Ledger.
   */
  async approveAccrual(functions: Functions, actionId: string, type: 'timesheet' | 'advance') {
    const approveFn = httpsCallable(functions, 'approveStaffAccrual');
    return approveFn({ actionId, type });
  },

  /**
   * Instant Status Toggle (Double Kill Protocol).
   */
  async toggleStaffStatus(db: Firestore, staff: Staff, currentStatus: boolean) {
    const registryRef = doc(db, REGISTRY_COLLECTION, staff.id);
    const update = {
      isActive: !currentStatus,
      updatedAt: new Date()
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
