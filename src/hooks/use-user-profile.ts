'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useUser, useFirebase } from '@/firebase/provider';
import { doc, onSnapshot, type DocumentReference, type DocumentData } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';

/**
 * @type PulseStatus
 * @description تعريف حالات دورة حياة النبضة السيادية
 */
export type PulseStatus = 'BOOTING' | 'ANONYMOUS' | 'IDENTIFIED' | 'STABLE' | 'ERR_RUPTURE';

/**
 * @hook useUserProfile
 * @description THE SOVEREIGN PULSE ENGINE (DIAMOND VERSION - SC-499)
 * المحرك المركزي لإدارة هوية المستخدم واستقرار النبض البرمجي.
 */
export function useUserProfile() {
  const { user, isUserLoading, userError } = useUser();
  const { firestore } = useFirebase();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [pulseStatus, setPulseStatus] = useState<PulseStatus>('BOOTING');
  const [profileError, setProfileError] = useState<Error | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  // Arterial Reference Protection
  const userProfileRef = useMemo<DocumentReference<DocumentData> | null>(() => {
    if (user?.uid && firestore) {
      return doc(firestore, 'users', user.uid);
    }
    return null;
  }, [user?.uid, !!firestore]);

  useEffect(() => {
    // Kill existing pulse
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }

    // 1. Initial Booting Stage
    if (isUserLoading) {
      setPulseStatus('BOOTING');
      return;
    }

    // 2. Identification & Anonymous Handling
    if (!user) {
      setProfile(null);
      setPulseStatus('ANONYMOUS');
      return;
    }

    // 3. Establish Arterial Connection (Real-time Snapshot)
    setPulseStatus('IDENTIFIED');
    const unsubscribe = onSnapshot(
      userProfileRef!,
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          setProfile({ id: docSnapshot.id, ...docSnapshot.data() } as UserProfile);
          setPulseStatus('STABLE'); // The Ultimate Active State
        } else {
          setProfile(null);
          setPulseStatus('STABLE'); // Stable even if new profile pending
        }
      },
      (error) => {
        if (error.code !== 'permission-denied') {
          console.error("[useUserProfile] Pulse Rupture:", error);
          setProfileError(error);
          setPulseStatus('ERR_RUPTURE');
        } else {
          //Benign flicker during auth sync
          setPulseStatus('ANONYMOUS');
        }
      }
    );
    unsubscribeRef.current = unsubscribe;

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [userProfileRef, isUserLoading, user]);

  return {
    user,
    profile,
    pulseStatus,
    userProfileRef,
    isLoading: pulseStatus === 'BOOTING' || pulseStatus === 'IDENTIFIED',
    isStable: pulseStatus === 'STABLE',
    error: userError || profileError,
  };
}
