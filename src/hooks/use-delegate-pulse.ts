'use client';

import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';

/**
 * @hook useDelegatePulse
 * @description THE PURIFIED ACHIEVEMENT ARTERY (SCR-851 - TARGET TRACKER)
 * Protocol 88: Single Document Read for performance absolute purity.
 * Doctrine: Tracks completed trips vs target. No wallets. No withdrawals.
 */
export function useDelegatePulse() {
  const { user } = useUser();
  const firestore = useFirestore();

  // 🛰️ ARTERIAL PULSE: Reads only the Staff Registry for current trip count
  const profileRef = useMemoFirebase(() => 
    (firestore && user) ? doc(firestore, 'staff_registry', user.uid) : null
  , [firestore, user]);

  const { data: agentProfile, isLoading } = useDoc<any>(profileRef);

  return {
    metrics: {
      target: agentProfile?.agentTarget || 50, // التارجت المطلوب
      current: agentProfile?.currentBalance || 0, // عدد الرحلات المنجزة
      bonus: agentProfile?.agentBonus || 0, // المكافأة المستهدفة
      currency: 'JOD'
    },
    isLoading
  };
}
