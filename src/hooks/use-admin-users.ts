'use client';

import { useMemo, useEffect } from 'react';
import { useFirestore, useFunctions, useCollection } from '@/firebase';
import { httpsCallable } from 'firebase/functions';
import { collection, query, orderBy, limit, where } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';

/**
 * @hook useAdminUsers
 * @description THE REINFORCED SOVEREIGN RADAR (SC-620-URL-SYNC)
 * [SC-620]: Eradicated "Truth Faking" by deriving state directly from URL and LocalStorage.
 * Context Integrity: Filters persist across refreshes.
 */
export function useAdminUsers() {
  const firestore = useFirestore();
  const functions = useFunctions();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // 1. Artery Sync: Derive filters from URL or memory (Protocol 30)
  const filters = useMemo(() => ({
    country: searchParams.get('country') || 'all',
    status: searchParams.get('status') || 'all',
  }), [searchParams]);

  // 2. Geo-Memory Restoration
  useEffect(() => {
    const memory = localStorage.getItem('safar_admin_geo_memory');
    if (!searchParams.get('country') && memory && memory !== 'all') {
      const params = new URLSearchParams(searchParams.toString());
      params.set('country', memory);
      router.replace(`${pathname}?${params.toString()}`);
    }
  }, [searchParams, pathname, router]);

  const setFilterCountry = (val: string) => {
    localStorage.setItem('safar_admin_geo_memory', val);
    const params = new URLSearchParams(searchParams.toString());
    if (val === 'all') params.delete('country');
    else params.set('country', val);
    router.replace(`${pathname}?${params.toString()}`);
  };

  const setFilterStatus = (val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val === 'all') params.delete('status');
    else params.set('status', val);
    router.replace(`${pathname}?${params.toString()}`);
  };

  // 🛰️ Live Radar Query (Optimized for Protocol 88)
  const usersQuery = useMemo(() => {
    if (!firestore) return null;
    
    let constraints: any[] = [
      where('role', 'in', ['carrier', 'traveler']),
      orderBy('createdAt', 'desc'), 
      limit(50) 
    ];

    if (filters.country !== 'all') {
      constraints.push(where('operatingCountry', '==', filters.country));
    }
    
    return query(collection(firestore, 'users'), ...constraints);
  }, [firestore, filters.country]);

  const { data: rawUsers, isLoading: loading, error } = useCollection<UserProfile>(usersQuery);

  // Index Failure Sensor (Protocol 12)
  useEffect(() => {
    if (error && (error as any).code === 'failed-precondition') {
        console.error("[Sovereign Guard] Composite Index Required.");
        toast({
            variant: "destructive",
            title: "⚠️ خلل في المسح الراداري",
            description: "الفهرس المطلوب مفقود. يرجى مراجعة سجلات المطور."
        });
    }
  }, [error, toast]);

  // Client-side Filter Layer (Ensures responsiveness without redundant DB hits)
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

    toast({ title: "جاري الإنفاذ سحابياً..." });

    try {
        const toggleFn = httpsCallable(functions, 'toggleUserFreezeStatus');
        await toggleFn({ targetUserId: id, freezeType, reason: reason.trim() });
        toast({ title: "تم التوثيق والإنفاذ بنجاح ✅" });
    } catch (err: any) {
      toast({ 
        variant: "destructive", 
        title: "فشل الإنفاذ", 
        description: err.message || "خطأ سحابي داخلي." 
      });
    }
  };

  return { 
    users, 
    loading, 
    toggleUserFreeze, 
    setFilterCountry, 
    setFilterStatus, 
    filters,
    fetchUsers: () => { /* Sync handled by useCollection */ } 
  };
}
