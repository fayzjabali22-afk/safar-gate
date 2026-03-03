'use client';

import { useState, useEffect, useCallback } from 'react';
import { useFirestore, useFunctions } from '@/firebase';
import { httpsCallable } from 'firebase/functions';
import { collection, query, orderBy, limit, getDocs, startAfter, where, type QueryDocumentSnapshot } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';

/**
 * @hook useAdminUsers
 * @description THE STERILIZED AUDIENCE ENGINE (SC-569-STERILIZED)
 * Protocol 30: Strictly isolates Public Audience from Staff.
 * Protocol 88: Server-side geo-filtering and pagination.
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
    status: 'all',
  });

  const setFilterCountry = (val: string) => {
    setLastDoc(null);
    setFilters(prev => ({ ...prev, country: val }));
  };

  const setFilterStatus = (val: string) => {
    setLastDoc(null);
    setFilters(prev => ({ ...prev, status: val }));
  };

  const fetchUsers = useCallback(async (isNextPage = false) => {
    if (!firestore) return;
    
    if (isNextPage) setLoadingMore(true);
    else {
      setLoading(true);
      setUsers([]); 
      setLastDoc(null);
    }

    try {
      // [SSOT]: Isolation Policy - Carriers & Travelers only.
      let constraints: any[] = [
        where('role', 'in', ['carrier', 'traveler']),
        orderBy('createdAt', 'desc'), 
        limit(20)
      ];

      if (filters.country !== 'all') {
        constraints.push(where('operatingCountry', '==', filters.country));
      }
      
      let q = query(collection(firestore, 'users'), ...constraints);
      if (isNextPage && lastDoc) q = query(q, startAfter(lastDoc));

      const snapshot = await getDocs(q);
      let fetchedUsers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProfile));
      
      // Status filtering logic (Behavioral vs Financial)
      if (filters.status === 'active') {
          fetchedUsers = fetchedUsers.filter(u => !u.isDeactivated && !u.isFinancialFrozen);
      } else if (filters.status === 'frozen') {
          fetchedUsers = fetchedUsers.filter(u => u.isDeactivated || u.isFinancialFrozen);
      }

      setHasMore(snapshot.docs.length === 20);
      setUsers(prev => isNextPage ? [...prev, ...fetchedUsers] : fetchedUsers);
      setLastDoc(snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null);

    } catch (error: any) {
      console.error("[Sovereign Audit] Pulse Lost:", error);
      toast({ variant: "destructive", title: "فشل المسح الراداري", description: error.message });
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [firestore, filters, lastDoc, toast]);

  useEffect(() => {
    fetchUsers(false);
  }, [filters.country, filters.status, fetchUsers]);

  const toggleUserFreeze = async (action: 'finance_freeze' | 'security_freeze', id: string, currentStatus: boolean) => {
    if (!functions) return;

    const freezeType = action === 'security_freeze' ? 'behavioral' : 'financial';
    const isFreezing = !currentStatus;
    const actionLabel = action === 'security_freeze' 
        ? (isFreezing ? '⛔ حظر أمني' : '🔓 رفع حظر') 
        : (isFreezing ? '❄️ تجميد مالي' : '💸 فك تجميد');

    const reason = prompt(`⚠️ تأكيد إجراء سيادي: ${actionLabel}\nيرجى كتابة السبب للتوثيق الجنائي:`);
    if (!reason || reason.trim().length < 5) return;

    toast({ title: "جاري التنفيذ سحابياً..." });

    try {
        const toggleFn = httpsCallable(functions, 'toggleUserFreezeStatus');
        await toggleFn({ targetUserId: id, freezeType, reason: reason.trim() });
        toast({ title: "تم الإنفاذ بنجاح ✅" });
        fetchUsers(false);
    } catch (error: any) {
      toast({ variant: "destructive", title: "فشل الإنفاذ", description: error.message });
    }
  };

  return { users, loading, loadingMore, hasMore, fetchUsers, toggleUserFreeze, setFilterCountry, setFilterStatus, filters };
}
