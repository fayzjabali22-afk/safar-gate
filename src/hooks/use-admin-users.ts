
'use client';

import { useMemo, useCallback } from 'react';
import { useFirestore, useFunctions, useCollection } from '@/firebase';
import { httpsCallable } from 'firebase/functions';
import { collection, query, orderBy, limit, where } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';

/**
 * @hook useAdminUsers
 * @description THE UNIFIED SOVEREIGN ENGINE (DIAMOND STERILIZED - SC-716)
 * [SC-716]: Unified logic for the Sovereign Radar. Supports high-density filtering.
 * Protocol 16: Sterilized. Protocol 88: Resource Protection.
 */
export function useAdminUsers() {
  const firestore = useFirestore();
  const functions = useFunctions();
  const { toast } = useToast();
  const tError = useTranslations('errorDictionary');
  const tCommon = useTranslations('common');
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Protocol 55: URL-Persistent Context (Context Integrity)
  const filters = useMemo(() => ({
    country: searchParams.get('country') || 'all',
    status: searchParams.get('status') || 'all',
    role: searchParams.get('role') || 'all',
    query: searchParams.get('q') || '',
    category: searchParams.get('vcat') || 'all',
  }), [searchParams]);

  const updateFilter = useCallback((key: string, val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val === 'all' || !val) params.delete(key);
    else params.set(key, val);
    
    if (key === 'country') localStorage.setItem('safar_admin_geo_memory', val);
    
    router.replace(`${pathname}?${params.toString()}`);
  }, [router, pathname, searchParams]);

  // Unified Query: Optimized for the Master Radar
  const usersQuery = useMemo(() => {
    if (!firestore) return null;
    
    const constraints: any[] = [
      where('role', 'in', ['carrier', 'traveler'])
    ];

    if (filters.country !== 'all') constraints.push(where('operatingCountry', '==', filters.country));
    if (filters.role !== 'all') constraints.push(where('role', '==', filters.role));
    
    constraints.push(orderBy('createdAt', 'desc'));
    constraints.push(limit(250)); // Increased limit for the unified table
    
    return query(collection(firestore, 'users'), ...constraints);
  }, [firestore, filters.country, filters.role]);

  const { data: rawUsers, isLoading: loading } = useCollection<UserProfile>(usersQuery);

  // High-performance Local Refinement (Protocol 88)
  const users = useMemo(() => {
    if (!rawUsers) return [];
    
    let filtered = rawUsers;
    
    if (filters.status === 'active') {
        filtered = filtered.filter(u => !u.isDeactivated && !u.isFinancialFrozen);
    } else if (filters.status === 'frozen') {
        filtered = filtered.filter(u => u.isDeactivated || u.isFinancialFrozen);
    }

    if (filters.category !== 'all') {
        filtered = filtered.filter(u => u.vehicleCategory === filters.category);
    }

    if (filters.query) {
        const q = filters.query.toLowerCase();
        filtered = filtered.filter(u => 
            u.firstName?.toLowerCase().includes(q) || 
            u.lastName?.toLowerCase().includes(q) || 
            u.phoneNumber?.includes(q) ||
            u.email?.toLowerCase().includes(q)
        );
    }
    
    return filtered;
  }, [rawUsers, filters.status, filters.query, filters.category]);

  const toggleUserFreeze = useCallback(async (action: 'finance_freeze' | 'security_freeze', id: string, currentStatus: boolean) => {
    if (!functions) return;

    const freezeType = action === 'security_freeze' ? 'behavioral' : 'financial';
    const isFreezing = !currentStatus;
    const actionLabel = action === 'security_freeze' 
        ? (isFreezing ? '⛔ حظر أمني' : '🔓 رفع حظر') 
        : (isFreezing ? '❄️ تجميد مالي' : '💸 فك تجميد');

    const reason = prompt(`⚠️ تأكيد إجراء سيادي: ${actionLabel}\nيرجى كتابة السبب للتوثيق الجنائي في سجل إدارة الميدان:`);
    if (!reason || reason.trim().length < 5) return;

    try {
        const toggleFn = httpsCallable(functions, 'toggleUserFreezeStatus');
        await toggleFn({ targetUserId: id, freezeType, reason: reason.trim() });
        toast({ title: tCommon('success'), description: "تمَّ إنفاذ القرار وتوثيقه في السجل الميداني." });
    } catch (err: any) {
      toast({ 
        variant: "destructive", 
        title: tCommon('error'), 
        description: tError(err.message || 'DEFAULT') 
      });
    }
  }, [functions, toast, tCommon, tError]);

  return { 
    users, 
    loading, 
    toggleUserFreeze, 
    updateFilter,
    filters
  };
}
