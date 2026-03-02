'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useUser, useFirebase } from '@/firebase/provider';
import { doc, onSnapshot, collection, query, where, type DocumentReference, type DocumentData } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';

/**
 * @type PulseStatus
 * @description حالات دورة حياة النبضة السيادية
 */
export type PulseStatus = 'BOOTING' | 'ANONYMOUS' | 'IDENTIFIED' | 'STABLE' | 'ERR_RUPTURE';

/**
 * @hook useUserProfile
 * @description THE SOVEREIGN PULSE ENGINE (DIAMOND VERSION - SC-538)
 * المحرك المركزي لإدارة هوية المستخدم واستقرار النبض البرمجي واللوجستي.
 * يراقب الانشغال (Engagement) لحظياً لضمان "وحدة الحقيقة" في كامل النظام.
 */
export function useUserProfile() {
  const { user, isUserLoading, userError } = useUser();
  const { firestore } = useFirebase();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEngaged, setIsEngaged] = useState<boolean>(false);
  const [engagementType, setEngagementType] = useState<'NONE' | 'INTENT' | 'BOOKING'>('NONE');
  const [activeEngagement, setActiveEngagement] = useState<{id: string, status: string} | null>(null);
  const [pulseStatus, setPulseStatus] = useState<PulseStatus>('BOOTING');
  const [profileError, setProfileError] = useState<Error | null>(null);
  
  const unsubscribeProfile = useRef<(() => void) | null>(null);
  const unsubscribeEngage = useRef<(() => void) | null>(null);

  const userProfileRef = useMemo<DocumentReference<DocumentData> | null>(() => {
    if (user?.uid && firestore) {
      return doc(firestore, 'users', user.uid);
    }
    return null;
  }, [user?.uid, !!firestore]);

  useEffect(() => {
    if (unsubscribeProfile.current) unsubscribeProfile.current();
    if (unsubscribeEngage.current) unsubscribeEngage.current();

    if (isUserLoading) {
      setPulseStatus('BOOTING');
      return;
    }

    if (!user) {
      setProfile(null);
      setIsEngaged(false);
      setEngagementType('NONE');
      setPulseStatus('ANONYMOUS');
      return;
    }

    setPulseStatus('IDENTIFIED');

    // 1. نبضة الهوية (Identity Pulse)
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
          setProfileError(error);
          setPulseStatus('ERR_RUPTURE');
        }
      }
    );

    // 2. مستشعر الانشغال (Engagement Pulse)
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

    const updateEngageStatus = (bookingSnap: any, intentSnap: any) => {
      if (!bookingSnap.empty) {
        const b = bookingSnap.docs[0].data();
        setIsEngaged(true);
        setEngagementType('BOOKING');
        setActiveEngagement({ id: bookingSnap.docs[0].id, status: b.status });
      } else if (!intentSnap.empty) {
        const i = intentSnap.docs[0].data();
        setIsEngaged(true);
        setEngagementType('INTENT');
        setActiveEngagement({ id: intentSnap.docs[0].id, status: i.status });
      } else {
        setIsEngaged(false);
        setEngagementType('NONE');
        setActiveEngagement(null);
      }
    };

    let lastBookingSnap: any = { empty: true };
    let lastIntentSnap: any = { empty: true };

    const unsubB = onSnapshot(bookingsQuery, (snap) => {
      lastBookingSnap = snap;
      updateEngageStatus(lastBookingSnap, lastIntentSnap);
    });

    const unsubI = onSnapshot(intentsQuery, (snap) => {
      lastIntentSnap = snap;
      updateEngageStatus(lastBookingSnap, lastIntentSnap);
    });

    unsubscribeEngage.current = () => { unsubB(); unsubI(); };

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
    activeEngagement,
    pulseStatus,
    isLoading: pulseStatus === 'BOOTING' || pulseStatus === 'IDENTIFIED',
    error: userError || profileError,
  };
}