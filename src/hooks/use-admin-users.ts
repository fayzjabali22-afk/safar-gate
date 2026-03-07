'use client';

import { useMemo, useEffect, useCallback } from 'react';
import { useFirestore, useFunctions, useCollection } from '@/firebase';
import { httpsCallable } from 'firebase/functions';
import { collection, query, orderBy, limit, where } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';

/**
 * @hook useAdminUsers
 * @description THE REINFORCED SOVEREIGN RADAR (DIAMOND STABILITY - SC-711)
 * [SC-711]: Advanced Intelligence Engine. 
 * Protocol 88: Optimized fetch with limit(50).
 * Protocol 43: Decoupled logic from visual presentation.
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

  // Protocol 55: Context Integrity via URL
  const filters = useMemo(() => ({
    country: searchParams.get('country') || 'all',
    status: searchParams.get('status') || 'all',
    role: searchParams.get('role') || 'all',
    query: searchParams.get('q') || '',
  }), [searchParams]);

  const updateFilter = useCallback((key: string, val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val === 'all' || !val) params.delete(key);
    else params.set(key, val);
    
    // Auto-save country to memory if it's a geo-change
    if (key === 'country') localStorage.setItem('safar_admin_geo_memory', val);
    
    router.replace(`${pathname}?${params.toString()}`);
  }, [router, pathname, searchParams]);

  const usersQuery = useMemo(() => {
    if (!firestore) return null;
    
    let constraints: any[] = [
      where('role', 'in', ['carrier', 'traveler'])
    ];

    if (filters.country !== 'all') constraints.push(where('operatingCountry', '==', filters.country));
    if (filters.role !== 'all') constraints.push(where('role', '==', filters.role));
    
    constraints.push(orderBy('createdAt', 'desc'));
    constraints.push(limit(50));
    
    return query(collection(firestore, 'users'), ...constraints);
  }, [firestore, filters.country, filters.role]);

  const { data: rawUsers, isLoading: loading } = useCollection<UserProfile>(usersQuery);

  // Advanced Local Filtering (Phase 1 Logic)
  const users = useMemo(() => {
    if (!rawUsers) return [];
    
    let filtered = rawUsers;
    
    // Status Filtering
    if (filters.status === 'active') {
        filtered = filtered.filter(u => !u.isDeactivated && !u.isFinancialFrozen);
    } else if (filters.status === 'frozen') {
        filtered = filtered.filter(u => u.isDeactivated || u.isFinancialFrozen);
    }

    // Text Search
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
  }, [rawUsers, filters.status, filters.query]);

  const toggleUserFreeze = async (action: 'finance_freeze' | 'security_freeze', id: string, currentStatus: boolean) => {
    if (!functions) return;

    const freezeType = action === 'security_freeze' ? 'behavioral' : 'financial';
    const isFreezing = !currentStatus;
    const actionLabel = action === 'security_freeze' 
        ? (isFreezing ? '⛔ حظر أمني' : '🔓 رفع حظر') 
        : (isFreezing ? '❄️ تجميد مالي' : '💸 فك تجميد');

    const reason = prompt(`⚠️ تأكيد إجراء سيادي: ${actionLabel}\nيرجى كتابة السبب للتوثيق الجنائي في شاشة الميدان:`);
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
  };

  return { 
    users, 
    loading, 
    toggleUserFreeze, 
    updateFilter,
    filters,
    fetchUsers: () => {} 
  };
}
