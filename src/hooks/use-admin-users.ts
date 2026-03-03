'use client';

import { useState, useEffect, useCallback } from 'react';
import { useFirestore, useFunctions } from '@/firebase';
import { httpsCallable } from 'firebase/functions';
import { collection, query, orderBy, limit, getDocs, startAfter, where, type QueryDocumentSnapshot } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';

/**
 * @hook useAdminUsers
 * @description THE REINFORCED ADMIN USER ENGINE (SC-566-REVISED)
 * Protocol 30: Strictly calls Cloud Functions for security-sensitive state changes.
 * Supports split 'behavioral' vs 'financial' freeze logic.
 */
export function useAdminUsers() {
  const firestore = useFirestore();
  const functions = useFunctions();
  const { toast } = useToast();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(true);

  const [filters, setFilters] = useState({
    country: 'all',
    class: 'all',
    status: 'all',
  });

  const setFilterCountry = (val: string) => setFilters(prev => ({ ...prev, country: val }));
  const setFilterClass = (val: string) => setFilters(prev => ({ ...prev, class: val }));
  const setFilterStatus = (val: string) => setFilters(prev => ({ ...prev, status: val }));

  const fetchUsers = useCallback(async (isNextPage = false) => {
    if (!firestore) return;
    
    if (isNextPage) {
      setLoadingMore(true);
    } else {
      setLoading(true);
      setUsers([]); 
      setLastDoc(null);
    }

    try {
      let constraints: any[] = [orderBy('createdAt', 'desc'), limit(20)];

      if (filters.country !== 'all') constraints.push(where('operatingCountry', '==', filters.country));
      if (filters.status === 'active') constraints.push(where('isDeactivated', '==', false), where('isFinancialFrozen', '==', false));
      if (filters.status === 'frozen') constraints.push(where('isFinancialFrozen', '==', true));
      
      let q = query(collection(firestore, 'users'), ...constraints);
      
      if (isNextPage && lastDoc) {
        q = query(q, startAfter(lastDoc));
      }

      const snapshot = await getDocs(q);
      const fetchedUsers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProfile));
      
      setHasMore(fetchedUsers.length === 20);
      setUsers(prev => isNextPage ? [...prev, ...fetchedUsers] : fetchedUsers);
      setLastDoc(snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null);

    } catch (error) {
      console.error("[Sovereign Audit] Query Failure:", error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [firestore, filters, lastDoc]);

  useEffect(() => {
    fetchUsers(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.country, filters.status]);

  /**
   * [SC-566-REVISED] THE CLASSIFIED TOGGLE: behavioral (Ban) vs financial (Freeze).
   */
  const toggleUserFreeze = async (action: 'finance_freeze' | 'security_freeze', id: string) => {
    if (!functions) {
        toast({ variant: 'destructive', title: 'خطأ', description: "النظام السحابي غير متصل." });
        return;
    }

    const freezeType = action === 'finance_freeze' ? 'financial' : 'behavioral';
    const actionName = action === 'finance_freeze' ? 'تجميد مالي (اشتراك)' : 'حظر أمني (طرد)';

    const reason = prompt(`⚠️ تأكيد إجراء: ${actionName}\n\nيرجى كتابة سبب الإجراء للتوثيق في السجل القانوني:`);
    
    if (reason === null) return; 
    if (reason.trim().length < 5) {
        toast({ variant: "destructive", title: "بيان السبب ناقص", description: "يجب كتابة سبب واضح (5 أحرف على الأقل)." });
        return;
    }

    toast({ title: "جاري تنفيذ الأمر السيادي...", description: "يتم تحديث الهوية سحابياً..." });

    try {
        const toggleFn = httpsCallable(functions, 'toggleUserFreezeStatus');
        
        await toggleFn({ 
            targetUserId: id, 
            freezeType: freezeType,
            reason: reason.trim()
        });
        
        toast({ 
            title: "تم الإنفاذ بنجاح ✅", 
            description: "تم تحديث حالة المستخدم وتعميم الحظر سحابياً.",
            className: "bg-green-50 text-green-900 border-green-200"
        });
        
        // Refresh to get fresh SSOT data
        fetchUsers(false);

    } catch (error: any) {
        console.error("[Sovereign Command Failure]:", error);
        toast({ 
            variant: "destructive", 
            title: "فشل الإنفاذ", 
            description: error.message || "حدث خطأ تقني في محرك العدالة." 
        });
    }
  };

  return {
    users,
    loading,
    loadingMore,
    hasMore,
    fetchUsers,
    toggleUserFreeze,
    setFilterCountry,
    setFilterClass,
    setFilterStatus,
    filters
  };
}