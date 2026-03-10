'use client';

import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useUser, useFirebase } from '@/firebase/provider';
import { doc, onSnapshot, type DocumentReference, type DocumentData } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import type { UserProfile } from '@/lib/data';
import { SOVEREIGN_MASTER_EMAIL } from '@/lib/constants';

export type PulseStatus = 'BOOTING' | 'ANONYMOUS' | 'IDENTIFIED' | 'STABLE' | 'ERR_RUPTURE';
export type SecurityLevel = 'MASTER' | 'ADMIN' | 'STAFF' | 'USER';
export type EngagementType = 'NONE' | 'ACTIVE_TRIP' | 'BOOKING' | 'INTENT';

/**
 * @hook useUserProfile
 * @description THE REINFORCED SECURITY & ENGAGEMENT REACTOR (DIAMOND STERILIZED - SC-837 V1.0 - GHOST ERADICATOR)
 * [SC-837]: Eradicated "Ghost Twinning" by enforcing atomic listener termination via pulse refs.
 * Protocol 16: Sterilized. Protocol 88: Zero-Waste.
 */
export function useUserProfile() {
  const { user, isUserLoading, userError } = useUser();
  const { firestore, auth } = useFirebase();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [pulseStatus, setPulseStatus] = useState<PulseStatus>('BOOTING');
  const [profileError, setProfileError] = useState<Error | null>(null);
  
  const [activeEngagement, setActiveEngagement] = useState<{ id: string; data: any } | null>(null);
  const [engagementType, setEngagementType] = useState<EngagementType>('NONE');

  const unsubscribeProfile = useRef<(() => void) | null>(null);
  const unsubscribeEngagement = useRef<(() => void) | null>(null);

  // [PROTOCOL 88]: Pulse Guard Refs to prevent redundant listener restarts and "Shadow Twins"
  const lastEngagementId = useRef<string | null>(null);
  const lastEngagementType = useRef<EngagementType>('NONE');

  const isMaster = useMemo(() => 
    user?.email?.toLowerCase() === SOVEREIGN_MASTER_EMAIL.toLowerCase()
  , [user?.email]);

  const securityLevel = useMemo<SecurityLevel>(() => {
    if (isMaster) return 'MASTER';
    if (profile?.role === 'owner' || profile?.role === 'admin' || profile?.isAdmin) return 'ADMIN';
    if (['operations_manager', 'support', 'developer', 'agent'].includes(profile?.role || '')) return 'STAFF';
    return 'USER';
  }, [isMaster, profile?.role, profile?.isAdmin]);

  const userProfileRef = useMemo<DocumentReference<DocumentData> | null>(() => {
    if (user?.uid && firestore) return doc(firestore, 'users', user.uid);
    return null;
  }, [user?.uid, !!firestore]);

  const checkPermission = useCallback((permissionKey: string): boolean => {
    if (securityLevel === 'MASTER') return true;
    if (!profile) return false;
    if (profile.role === 'owner') return true;
    return !!(profile?.permissions as any)?.[permissionKey];
  }, [profile, securityLevel]);

  // --- 🛰️ THE ENGAGEMENT REACTOR (GHOST TERMINATOR) ---
  const startEngagementPulse = useCallback((id: string, type: EngagementType) => {
    // [SCR-837] SHADOW TWIN ERADICATION: Atomic check before pulse initiation
    if (id === lastEngagementId.current && type === lastEngagementType.current) return;

    // [PROTOCOL 14] ATOMIC CLEANUP: Sever any old ghost twin before creating a new one
    if (unsubscribeEngagement.current) {
        unsubscribeEngagement.current();
        unsubscribeEngagement.current = null;
    }
    
    lastEngagementId.current = id;
    lastEngagementType.current = type;

    if (!firestore || !id || type === 'NONE') {
        setActiveEngagement(null);
        setEngagementType('NONE');
        return;
    }

    const collectionName = type === 'ACTIVE_TRIP' || type === 'INTENT' ? 'trips' : 'bookings';
    const docRef = doc(firestore, collectionName, id);

    unsubscribeEngagement.current = onSnapshot(docRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        
        // [SC-806 V6.0] DESYNC SHIELD: Detect and terminate ghost engagements
        const isStale = data.status === 'Completed' || data.status === 'Cancelled' || data.status === 'Rejected';
        
        if (isStale) {
            setActiveEngagement(null);
            setEngagementType('NONE');
            // Permanently sever the connection to avoid ghost pulse
            if (unsubscribeEngagement.current) {
                unsubscribeEngagement.current();
                unsubscribeEngagement.current = null;
            }
        } else {
            setActiveEngagement({ id: snap.id, data: data });
            setEngagementType(type);
        }
      } else {
        // Source document deleted - immediate severance
        setActiveEngagement(null);
        setEngagementType('NONE');
        lastEngagementId.current = null;
        lastEngagementType.current = 'NONE';
        if (unsubscribeEngagement.current) {
            unsubscribeEngagement.current();
            unsubscribeEngagement.current = null;
        }
      }
    }, (err) => {
        console.warn(`[Engagement Pulse] Rupture for ${id}:`, err.message);
    });
  }, [firestore]);

  useEffect(() => {
    // [SCR-837] NUCLEAR CLEANUP: Pulse key must be cut before restart
    if (unsubscribeProfile.current) {
        unsubscribeProfile.current();
        unsubscribeProfile.current = null;
    }

    if (isUserLoading) {
      setPulseStatus('BOOTING');
      return;
    }

    if (!user) {
      setProfile(null);
      setPulseStatus('ANONYMOUS');
      setActiveEngagement(null);
      setEngagementType('NONE');
      lastEngagementId.current = null;
      lastEngagementType.current = 'NONE';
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
          
          // [SSOT]: Logical precedence for engagement triggering
          if (data.currentActiveTripId) {
            startEngagementPulse(data.currentActiveTripId, 'ACTIVE_TRIP');
          } else if ((data as any).activeBookingId) {
            startEngagementPulse((data as any).activeBookingId, 'BOOKING');
          } else if ((data as any).activeIntentId) {
            startEngagementPulse((data as any).activeIntentId, 'INTENT');
          } else {
            // Clean severance when no pointers exist
            setActiveEngagement(null);
            setEngagementType('NONE');
            lastEngagementId.current = null;
            lastEngagementType.current = 'NONE';
            if (unsubscribeEngagement.current) {
                unsubscribeEngagement.current();
                unsubscribeEngagement.current = null;
            }
          }

          setPulseStatus('STABLE');
        } else {
          setProfile(null);
          setPulseStatus('STABLE');
        }
      },
      (error) => {
        console.warn("[Pulse Artery] Rupture detected:", error.message);
        setProfileError(error);
        setPulseStatus('ERR_RUPTURE');
      }
    );

    return () => {
      if (unsubscribeProfile.current) unsubscribeProfile.current();
      if (unsubscribeEngagement.current) unsubscribeEngagement.current();
    };
  }, [userProfileRef, isUserLoading, user, auth, startEngagementPulse]);

  return {
    user,
    profile,
    pulseStatus,
    securityLevel,
    isMaster,
    isLoading: pulseStatus === 'BOOTING' || pulseStatus === 'IDENTIFIED',
    isEngaged: engagementType !== 'NONE',
    engagementType,
    activeEngagement,
    error: userError || profileError,
    userProfileRef,
    checkPermission
  };
}
