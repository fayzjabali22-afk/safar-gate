'use client';

import { useState, useEffect, useCallback } from 'react';
import { useFirestore, useFunctions } from '@/firebase';
import { httpsCallable } from 'firebase/functions';
import { collection, query, orderBy, limit, getDocs, startAfter, where, type QueryDocumentSnapshot } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';

/**
 * @hook useAdminUsers
 * @description THE REINFORCED AUDIENCE ENGINE (SC-568-ISOLATION)
 * Protocol 30: Strictly calls Cloud Functions for security-sensitive state changes.
 * [SC-568]: Enforces Role Isolation - Fetches only Public Audience (Carriers/Travelers).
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
      // [SC-568] ARTERIAL ISOLATION: Base constraints to fetch only Carriers and Travelers
      // This ensures Staff/Admins are handled strictly in the Staff Registry.
      let constraints: any[] = [
        where('role', 'in', ['carrier', 'traveler']),
        orderBy('createdAt', 'desc'), 
        limit(20)
      ];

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
      console.error("[Sovereign Audit] Audience Query Failure:", error);
      toast({ 
        variant: "destructive", 
        title: "خلل في المسح الراداري", 
        description: "يرجى التأكد من وجود الفهارس (Indexes) اللازمة في Firebase." 
      });
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [firestore, filters, lastDoc, toast]);

  useEffect(() => {
    fetchUsers(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.country, filters.status]);

  /**
   * [SC-567] THE CLASSIFIED TRIGGER
   * action: 'security_freeze' -> Behavioral (Total Ban)
   * action: 'finance_freeze' -> Financial (Restriction)
   */
  const toggleUserFreeze = async (action: 'finance_freeze' | 'security_freeze', id: string, currentStatus: boolean) => {
    if (!functions) {
        toast({ variant: 'destructive', title: 'خطأ اتصال', description: "النظام السحابي غير متصل." });
        return;
    }

    const freezeType = action === 'security_freeze' ? 'behavioral' : 'financial';
    const isFreezing = !currentStatus;
    const actionLabel = action === 'security_freeze' 
        ? (isFreezing ? '⛔ حظر أمني (طرد نهائي)' : '🔓 رفع الحظر الأمني') 
        : (isFreezing ? '❄️ تجميد مالي (تقييد)' : '💸 فك التجميد المالي');

    const reason = prompt(`⚠️ تأكيد إجراء سيادي: ${actionLabel}\n\nيرجى كتابة سبب الإجراء لتوثيقه في السجل الجنائي:`);
    
    if (reason === null) return; 
    if (reason.trim().length < 5) {
        toast({ variant: "destructive", title: "بيان السبب ناقص", description: "يجب كتابة سبب واضح (5 أحرف على الأقل)." });
        return;
    }

    toast({ title: "جاري التنفيذ...", description: "يتم تحديث الهوية سحابياً..." });

    try {
        const toggleFn = httpsCallable(functions, 'toggleUserFreezeStatus');
        
        await toggleFn({ 
            targetUserId: id, 
            freezeType: freezeType,
            reason: reason.trim()
        });
        
        toast({ 
            title: "تم الإنفاذ بنجاح ✅", 
            description: `تم تطبيق الإجراء: ${actionLabel}`,
            className: "bg-green-50 text-green-900 border-green-200"
        });
        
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
