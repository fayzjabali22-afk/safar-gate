'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useFunctions, useCollection } from '@/firebase';
import { httpsCallable } from 'firebase/functions';
import { collection, query, orderBy, limit, where } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';

/**
 * @hook useAdminUsers
 * @description THE LIVE AUDIENCE RADAR (STERILIZED - SC-584-RADAR)
 * Protocol 30: Strictly isolates Public Audience from Staff.
 * [SC-584]: Refactored to Real-Time Push (useCollection) to eradicate State Desync.
 */
export function useAdminUsers() {
  const firestore = useFirestore();
  const functions = useFunctions();
  const { toast } = useToast();

  const [filters, setFilters] = useState({
    country: 'all',
    status: 'all',
  });

  const setFilterCountry = (val: string) => {
    setFilters(prev => ({ ...prev, country: val }));
  };

  const setFilterStatus = (val: string) => {
    setFilters(prev => ({ ...prev, status: val }));
  };

  // 🛰️ Live Radar Query (Eradicates Fetch Latency)
  const usersQuery = useMemo(() => {
    if (!firestore) return null;
    
    let constraints: any[] = [
      where('role', 'in', ['carrier', 'traveler']),
      orderBy('createdAt', 'desc'), 
      limit(50) // Sufficient for live monitoring
    ];

    if (filters.country !== 'all') {
      constraints.push(where('operatingCountry', '==', filters.country));
    }
    
    return query(collection(firestore, 'users'), ...constraints);
  }, [firestore, filters.country]);

  const { data: rawUsers, isLoading: loading } = useCollection<UserProfile>(usersQuery);

  // 🧪 Client-side dynamic filtering for non-indexed status toggles
  const users = useMemo(() => {
    if (!rawUsers) return [];
    
    let filtered = rawUsers;
    if (filters.status === 'active') {
        filtered = filtered.filter(u => !u.isDeactivated && !u.isFinancialFrozen);
    } else if (filters.status === 'frozen') {
        filtered = filtered.filter(u => u.isDeactivated || u.isFinancialFrozen);
    }
    
    return filtered;
  }, [rawUsers, filters.status]);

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
        // No need to fetch manually, useCollection will update automatically.
    } catch (error: any) {
      toast({ variant: "destructive", title: "فشل الإنفاذ", description: error.message });
    }
  };

  return { 
    users, 
    loading, 
    toggleUserFreeze, 
    setFilterCountry, 
    setFilterStatus, 
    filters,
    fetchUsers: () => {} // Legacy bridge, now inert due to live pulse
  };
}
