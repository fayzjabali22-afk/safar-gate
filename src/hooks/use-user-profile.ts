'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useUser, useFirebase } from '@/firebase/provider';
import { doc, onSnapshot, collection, query, where, type DocumentReference, type DocumentData } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import type { UserProfile, Trip } from '@/lib/data';

export type PulseStatus = 'BOOTING' | 'ANONYMOUS' | 'IDENTIFIED' | 'STABLE' | 'ERR_RUPTURE';

/**
 * @hook useUserProfile
 * @description THE REINFORCED SOVEREIGN PULSE ENGINE (DIAMOND SEALED - SC-703)
 * [SC-703]: Injected "Strategic Silence Valve". 
 * Inhibits field engagement pulses for staff roles to protect resources (Protocol 88).
 * Protocol 16: Sterilized and optimized.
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
    if (unsubscribeEngage.current) {
        unsubscribeEngage.current();
        unsubscribeEngage.current = null;
    }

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

    unsubscribeProfile.current = onSnapshot(
      userProfileRef!,
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          const data = docSnapshot.data() as UserProfile;
          
          if (data.isDeactivated) {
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
      },
      (error) => {
        setProfileError(error);
        setPulseStatus('ERR_RUPTURE');
      }
    );

    return () => {
      if (unsubscribeProfile.current) unsubscribeProfile.current();
    };
  }, [userProfileRef, isUserLoading, user, auth]);

  useEffect(() => {
    if (unsubscribeEngage.current) unsubscribeEngage.current();
    if (!firestore || !user || !profile?.role) return;

    // [SC-703] STRATEGIC SILENCE VALVE (Protocol 88)
    // If the user is part of the command staff, they don't have field engagements.
    // This prevents redundant snapshot listeners for Admins/Owners.
    const STAFF_ROLES = ['admin', 'owner', 'operations_manager', 'developer', 'moderator', 'support'];
    if (STAFF_ROLES.includes(profile.role)) {
        setIsEngaged(false);
        setEngagementType('NONE');
        return;
    }

    const resetEngagement = () => {
        setIsEngaged(false);
        setEngagementType('NONE');
        setActiveEngagement(null);
    };

    const setupEngagementPulse = () => {
        let q;
        let type: 'NONE' | 'INTENT' | 'BOOKING' | 'ACTIVE_TRIP' = 'NONE';
        
        if (profile.role === 'carrier') {
            q = query(
                collection(firestore, 'trips'),
                where('carrierId', '==', user.uid),
                where('status', 'in', ['Planned', 'In-Transit'])
            );
            type = 'ACTIVE_TRIP';
        } else if (profile.role === 'traveler') {
            q = query(
                collection(firestore, 'bookings'),
                where('userId', '==', user.uid),
                where('status', 'in', ['Confirmed', 'Pending-Payment', 'Pending-Carrier-Confirmation'])
            );
            type = 'BOOKING';
        }

        if (!q) {
            resetEngagement();
            return;
        }

        unsubscribeEngage.current = onSnapshot(q, (snap) => {
            if (snap.empty) {
                if (profile.role === 'traveler' && type === 'BOOKING') {
                    const intentQ = query(
                        collection(firestore, 'trips'),
                        where('userId', '==', user.uid),
                        where('status', '==', 'Awaiting-Offers')
                    );
                    onSnapshot(intentQ, (intentSnap) => {
                        if (!intentSnap.empty) {
                            setIsEngaged(true);
                            setEngagementType('INTENT');
                            setActiveEngagement({ 
                                id: intentSnap.docs[0].id, 
                                status: intentSnap.docs[0].data().status,
                                data: { ...intentSnap.docs[0].data(), id: intentSnap.docs[0].id }
                            });
                        } else {
                            resetEngagement();
                        }
                    }, () => resetEngagement());
                } else {
                    resetEngagement();
                }
            } else {
                setIsEngaged(true);
                setEngagementType(type);
                setActiveEngagement({ 
                    id: snap.docs[0].id, 
                    status: snap.docs[0].data().status,
                    data: { ...snap.docs[0].data(), id: snap.docs[0].id }
                });
            }
        }, (err) => {
            console.error("[Engagement Pulse] Rupture:", err);
            resetEngagement();
        });
    };

    setupEngagementPulse();

    return () => {
      if (unsubscribeEngage.current) unsubscribeEngage.current();
    };
  }, [firestore, user, profile?.role]);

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
