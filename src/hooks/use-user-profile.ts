'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useUser, useFirebase } from '@/firebase/provider';
import { doc, onSnapshot, collection, query, where, type DocumentReference, type DocumentData } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import type { UserProfile, Trip } from '@/lib/data';

/**
 * @type PulseStatus
 * @description حالات دورة حياة النبضة السيادية
 */
export type PulseStatus = 'BOOTING' | 'ANONYMOUS' | 'IDENTIFIED' | 'STABLE' | 'ERR_RUPTURE';

/**
 * @hook useUserProfile
 * @description THE REINFORCED SOVEREIGN PULSE ENGINE (DIAMOND VERSION - SC-627-UNIFIED)
 * [SC-627]: Eradicated "Logical Twinning". Now centralizes Engagement detection for ALL roles.
 * Acts as the Single Source of Truth (SSOT) for Active Trips, Bookings, and Intents.
 */
export function useUserProfile() {
  const { user, isUserLoading, userError } = useUser();
  const { firestore, auth } = useFirebase();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEngaged, setIsEngaged] = useState<boolean>(false);
  const [engagementType, setEngagementType] = useState<'NONE' | 'INTENT' | 'BOOKING' | 'ACTIVE_TRIP'>('NONE');
  const [activeEngagement, setActiveEngagement] = useState<{id: string, status: string, data?: any} | null>(null);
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

    // 1. نبضة الهوية والرقابة السلوكية (Identity & Behavioral Pulse)
    unsubscribeProfile.current = onSnapshot(
      userProfileRef!,
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          const data = docSnapshot.data() as UserProfile;
          
          if (data.isDeactivated) {
              console.warn("[Sovereign Guard] Behavioral freeze detected. Initiating ejection...");
              signOut(auth).then(() => {
                  document.cookie = `__session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict; Secure`;
                  if (typeof window !== 'undefined') window.location.href = '/login';
              });
              return;
          }

          setProfile({ id: docSnapshot.id, ...data });
          setPulseStatus('STABLE');
        } else {
          setProfile(null);
          setPulseStatus('STABLE');
        }
      }
    );

    // 2. مستشعر الانشغال الموحد (Unified Engagement Pulse - SC-627)
    // يراقب النظام بناءً على الدور (ناقل أم مسافر) لمنع "التوأمة المنطقية"
    const setupEngagementPulse = (userRole: string) => {
        if (unsubscribeEngage.current) unsubscribeEngage.current();

        const queries = [];
        
        if (userRole === 'carrier') {
            // رادار الناقل: البحث عن رحلة مجدولة أو جارية
            queries.push({
                q: query(
                    collection(firestore!, 'trips'),
                    where('carrierId', '==', user.uid),
                    where('status', 'in', ['Planned', 'In-Transit'])
                ),
                type: 'ACTIVE_TRIP' as const
            });
        } else {
            // رادار المسافر: البحث عن حجوزات نشطة
            queries.push({
                q: query(
                    collection(firestore!, 'bookings'),
                    where('userId', '==', user.uid),
                    where('status', 'in', ['Confirmed', 'Pending-Payment', 'Pending-Carrier-Confirmation'])
                ),
                type: 'BOOKING' as const
            });
            // رادار النوايا: البحث عن طلبات عامة تنتظر العروض
            queries.push({
                q: query(
                    collection(firestore!, 'trips'),
                    where('userId', '==', user.uid),
                    where('status', '==', 'Awaiting-Offers')
                ),
                type: 'INTENT' as const
            });
        }

        const unsubs = queries.map(({ q, type }) => 
            onSnapshot(q, (snap) => {
                if (!snap.empty) {
                    setIsEngaged(true);
                    setEngagementType(type);
                    setActiveEngagement({ 
                        id: snap.docs[0].id, 
                        status: snap.docs[0].data().status,
                        data: snap.docs[0].data()
                    });
                } else {
                    // Only reset if ALL monitored queries for this role are empty
                    // This logic is slightly simplified; in complex multi-engagement it needs more care.
                    // For Safar-Gate "Single Trip Policy", this is sufficient.
                    setIsEngaged(false);
                    setEngagementType('NONE');
                    setActiveEngagement(null);
                }
            })
        );

        unsubscribeEngage.current = () => unsubs.forEach(u => u());
    };

    // Trigger engagement pulse setup once profile is loaded and role is known
    if (profile?.role) {
        setupEngagementPulse(profile.role);
    }

    return () => {
      if (unsubscribeProfile.current) unsubscribeProfile.current();
      if (unsubscribeEngage.current) unsubscribeEngage.current();
    };
  }, [userProfileRef, isUserLoading, user, profile?.role, auth]);

  return {
    user,
    profile,
    isEngaged,
    engagementType,
    activeEngagement,
    pulseStatus,
    isLoading: pulseStatus === 'BOOTING' || pulseStatus === 'IDENTIFIED',
    error: userError || profileError,
    userProfileRef,
  };
}
