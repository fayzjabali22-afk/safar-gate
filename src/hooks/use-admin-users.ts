'use client';

import { useMemo, useEffect } from 'react';
import { useFirestore, useFunctions, useCollection } from '@/firebase';
import { httpsCallable } from 'firebase/functions';
import { collection, query, orderBy, limit, where } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';

/**
 * @hook useAdminUsers
 * @description THE REINFORCED SOVEREIGN RADAR (DIAMOND STABILITY - SC-699)
 * [SC-699]: Fixed Query Constraint Ordering to match Firebase indexing best practices.
 * Added error logging for better forensics.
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

  const filters = useMemo(() => ({
    country: searchParams.get('country') || 'all',
    status: searchParams.get('status') || 'all',
  }), [searchParams]);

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

  const usersQuery = useMemo(() => {
    if (!firestore) return null;
    
    // [SC-699] Sovereign Order: Equality/In filters MUST come before Sort fields
    let constraints: any[] = [
      where('role', 'in', ['carrier', 'traveler'])
    ];

    if (filters.country !== 'all') {
      constraints.push(where('operatingCountry', '==', filters.country));
    }
    
    // Sort and limit at the end of the chain
    constraints.push(orderBy('createdAt', 'desc'));
    constraints.push(limit(50));
    
    return query(collection(firestore, 'users'), ...constraints);
  }, [firestore, filters.country]);

  const { data: rawUsers, isLoading: loading, error } = useCollection<UserProfile>(usersQuery);

  useEffect(() => {
    if (error) {
        console.error("[Sovereign Guard] Intelligence Rupture:", error);
        
        if ((error as any).code === 'failed-precondition') {
            toast({
                variant: "destructive",
                title: tCommon('error'),
                description: "الفهرس المطلوب مفقود. يرجى مراجعة سجلات المطور."
            });
        }
    }
  }, [error, toast, tCommon]);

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

    try {
        const toggleFn = httpsCallable(functions, 'toggleUserFreezeStatus');
        await toggleFn({ targetUserId: id, freezeType, reason: reason.trim() });
        toast({ title: tCommon('success') });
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
    setFilterCountry, 
    setFilterStatus, 
    filters,
    fetchUsers: () => { /* Sync handled by useCollection */ } 
  };
}
