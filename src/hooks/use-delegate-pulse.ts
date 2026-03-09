'use client';

import { useMemo } from 'react';
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection, query, orderBy, limit, where } from 'firebase/firestore';
import type { DelegateProfile, Commission, Referral } from '@/lib/data';

/**
 * @hook useDelegatePulse
 * @description THE REINFORCED DELEGATE ARTERY (SC-700)
 * Provides real-time synchronization for delegate stats, commissions, and referrals.
 * Protocol 88: Memoized queries to prevent redundant cloud reads.
 */
export function useDelegatePulse() {
  const { user } = useUser();
  const firestore = useFirestore();

  // 🛰️ ARTERIAL PULSE: The 1:1 Delegate Profile
  const profileRef = useMemoFirebase(() => 
    (firestore && user) ? doc(firestore, 'users', user.uid, 'delegateProfile', 'default') : null
  , [firestore, user]);

  const { data: delegateProfile, isLoading: loadingProfile } = useDoc<DelegateProfile>(profileRef);

  // 💰 FINANCIAL PULSE: Recent Commissions
  // [SC-700]: Filter only EARNED or PAID status for visibility
  const commissionsQuery = useMemoFirebase(() => 
    (firestore && user) ? query(
      collection(firestore, 'users', user.uid, 'commissions'),
      where('status', 'in', ['EARNED', 'PAID']),
      orderBy('earnedAt', 'desc'),
      limit(20)
    ) : null
  , [firestore, user]);

  const { data: commissions, isLoading: loadingCommissions } = useCollection<Commission>(commissionsQuery);

  // 👥 FIELD PULSE: Recent Referrals
  const referralsQuery = useMemoFirebase(() => 
    (firestore && user) ? query(
      collection(firestore, 'users', user.uid, 'referrals'),
      orderBy('referredAt', 'desc'),
      limit(20)
    ) : null
  , [firestore, user]);

  const { data: referrals, isLoading: loadingReferrals } = useCollection<Referral>(referralsQuery);

  return {
    delegateProfile,
    commissions: commissions || [],
    referrals: referrals || [],
    isLoading: loadingProfile || loadingCommissions || loadingReferrals
  };
}
