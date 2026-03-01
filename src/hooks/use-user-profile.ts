'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useUser, useFirebase } from '@/firebase/provider';
import { doc, onSnapshot, collection, query, where, type DocumentReference, type DocumentData } from 'firebase/firestore';
import type { UserProfile, Booking, Trip } from '@/lib/data';

/**
 * @type PulseStatus
 * @description تعريف حالات دورة حياة النبضة السيادية
 */
export type PulseStatus = 'BOOTING' | 'ANONYMOUS' | 'IDENTIFIED' | 'STABLE' | 'ERR_RUPTURE';

/**
 * @hook useUserProfile
 * @description THE SOVEREIGN PULSE ENGINE (DIAMOND VERSION - SC-523)
 * المحرك المركزي لإدارة هوية المستخدم واستقرار النبض البرمجي واللوجستي.
 * يراقب الآن تفاصيل "الانشغال" (Engagement) لتقديم بيانات دقيقة للواجهة.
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

  // Arterial Reference Protection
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
      setActiveEngagement(null);
      setPulseStatus('ANONYMOUS');
      return;
    }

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
    // [SC-523] Enhanced Monitoring with specific IDs and Statuses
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
      const hasBooking = !bookingSnap.empty;
      const hasIntent = !intentSnap.empty;
      
      setIsEngaged(hasBooking || hasIntent);
      
      if (hasBooking) {
        const b = bookingSnap.docs[0].data();
        setEngagementType('BOOKING');
        setActiveEngagement({ id: bookingSnap.docs[0].id, status: b.status });
      } else if (hasIntent) {
        const i = intentSnap.docs[0].data();
        setEngagementType('INTENT');
        setActiveEngagement({ id: intentSnap.docs[0].id, status: i.status });
      } else {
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
    activeEngagement,
    pulseStatus,
    userProfileRef,
    isLoading: pulseStatus === 'BOOTING' || pulseStatus === 'IDENTIFIED',
    isStable: pulseStatus === 'STABLE',
    error: userError || profileError,
  };
}
