'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useUser, useFirebase } from '@/firebase/provider';
import { doc, onSnapshot, collection, query, where, type DocumentReference, type DocumentData } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';

/**
 * @type PulseStatus
 * @description تعريف حالات دورة حياة النبضة السيادية
 */
export type PulseStatus = 'BOOTING' | 'ANONYMOUS' | 'IDENTIFIED' | 'STABLE' | 'ERR_RUPTURE';

/**
 * @hook useUserProfile
 * @description THE SOVEREIGN PULSE ENGINE (DIAMOND VERSION - SC-521)
 * المحرك المركزي لإدارة هوية المستخدم واستقرار النبض البرمجي واللوجستي.
 * يراقب الآن حالة "الانشغال" (Engagement) لإنفاذ قاعدة الرحلة الواحدة.
 */
export function useUserProfile() {
  const { user, isUserLoading, userError } = useUser();
  const { firestore } = useFirebase();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEngaged, setIsEngaged] = useState<boolean>(false);
  const [engagementType, setEngagementType] = useState<'NONE' | 'INTENT' | 'BOOKING'>('NONE');
  const [pulseStatus, setPulseStatus] = useState<PulseStatus>('BOOTING');
  const [profileError, setProfileError] = useState<Error | null>(null);
  
  const unsubscribeProfile = useRef<(() => void) | null>(null);
  const unsubscribeEngage = useRef<(() => void) | null>(null);

  // Arterial Reference Protection
  const userProfileRef = useMemo<DocumentReference<DocumentData> | null>(() => {
    if (user?.uid && firestore) {
      return doc(firestore, 'users', user.uid);
    }
    return null;
  }, [user?.uid, !!firestore]);

  useEffect(() => {
    // Kill existing pulses to prevent duplication (Protocol 88)
    if (unsubscribeProfile.current) unsubscribeProfile.current();
    if (unsubscribeEngage.current) unsubscribeEngage.current();

    // 1. Initial Booting Stage
    if (isUserLoading) {
      setPulseStatus('BOOTING');
      return;
    }

    // 2. Identification & Anonymous Handling
    if (!user) {
      setProfile(null);
      setIsEngaged(false);
      setEngagementType('NONE');
      setPulseStatus('ANONYMOUS');
      return;
    }

    // 3. Establish Arterial Connection (Real-time Identity & Engagement)
    setPulseStatus('IDENTIFIED');

    // -- IDENTITY PULSE --
    unsubscribeProfile.current = onSnapshot(
      userProfileRef!,
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          setProfile({ id: docSnapshot.id, ...docSnapshot.data() } as UserProfile);
          setPulseStatus('STABLE');
        } else {
          setProfile(null);
          setPulseStatus('STABLE');
        }
      },
      (error) => {
        if (error.code !== 'permission-denied') {
          console.error("[useUserProfile] Profile Rupture:", error);
          setProfileError(error);
          setPulseStatus('ERR_RUPTURE');
        } else {
          setPulseStatus('ANONYMOUS');
        }
      }
    );

    // -- ENGAGEMENT SENSOR (PULSE) --
    // [SC-521] Monitoring active bookings and requests to enforce One-Active-Trip
    const bookingsQuery = query(
      collection(firestore!, 'bookings'),
      where('userId', '==', user.uid),
      where('status', 'in', ['Confirmed', 'Pending-Payment', 'Pending-Carrier-Confirmation'])
    );

    const intentsQuery = query(
      collection(firestore!, 'trips'),
      where('userId', '==', user.uid),
      where('status', '==', 'Awaiting-Offers')
    );

    let bookingsActive = false;
    let intentsActive = false;

    const updateEngageStatus = () => {
      const engaged = bookingsActive || intentsActive;
      setIsEngaged(engaged);
      setEngagementType(bookingsActive ? 'BOOKING' : intentsActive ? 'INTENT' : 'NONE');
    };

    const unsubB = onSnapshot(bookingsQuery, (snap) => {
      bookingsActive = !snap.empty;
      updateEngageStatus();
    });

    const unsubI = onSnapshot(intentsQuery, (snap) => {
      intentsActive = !snap.empty;
      updateEngageStatus();
    });

    unsubscribeEngage.current = () => {
      unsubB();
      unsubI();
    };

    return () => {
      if (unsubscribeProfile.current) unsubscribeProfile.current();
      if (unsubscribeEngage.current) unsubscribeEngage.current();
    };
  }, [userProfileRef, isUserLoading, user, !!firestore]);

  return {
    user,
    profile,
    isEngaged,
    engagementType,
    pulseStatus,
    userProfileRef,
    isLoading: pulseStatus === 'BOOTING' || pulseStatus === 'IDENTIFIED',
    isStable: pulseStatus === 'STABLE',
    error: userError || profileError,
  };
}
