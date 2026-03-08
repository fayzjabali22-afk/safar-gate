'use client';

import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useUser, useFirebase } from '@/firebase/provider';
import { doc, onSnapshot, type DocumentReference, type DocumentData } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import type { UserProfile } from '@/lib/data';
import { SOVEREIGN_MASTER_EMAIL } from '@/lib/constants';

export type PulseStatus = 'BOOTING' | 'ANONYMOUS' | 'IDENTIFIED' | 'STABLE' | 'ERR_RUPTURE';
export type SecurityLevel = 'MASTER' | 'ADMIN' | 'STAFF' | 'USER';

/**
 * @hook useUserProfile
 * @description THE REINFORCED SECURITY REACTOR (DIAMOND STERILIZED - SC-806 V4.6 - SEALED)
 * [SC-806 V4.6]: Injected Master DNA & Security Level Reactor.
 * Protocol 16: Sterilized. Protocol 30: Dictatorship of the Token.
 */
export function useUserProfile() {
  const { user, isUserLoading, userError } = useUser();
  const { firestore, auth } = useFirebase();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [pulseStatus, setPulseStatus] = useState<PulseStatus>('BOOTING');
  const [profileError, setProfileError] = useState<Error | null>(null);
  
  const unsubscribeProfile = useRef<(() => void) | null>(null);

  // [PROTOCOL 30]: Authority Sensor with Centralized Master DNA
  const isMaster = useMemo(() => 
    user?.email?.toLowerCase() === SOVEREIGN_MASTER_EMAIL.toLowerCase()
  , [user?.email]);

  const securityLevel = useMemo<SecurityLevel>(() => {
    if (isMaster) return 'MASTER';
    if (profile?.role === 'owner' || profile?.role === 'admin' || profile?.isAdmin) return 'ADMIN';
    if (['operations_manager', 'support', 'developer'].includes(profile?.role || '')) return 'STAFF';
    return 'USER';
  }, [isMaster, profile?.role, profile?.isAdmin]);

  // [PROTOCOL 88]: Stable Arterial Reference
  const userProfileRef = useMemo<DocumentReference<DocumentData> | null>(() => {
    if (user?.uid && firestore) return doc(firestore, 'users', user.uid);
    return null;
  }, [user?.uid, !!firestore]);

  /**
   * @function checkPermission
   * @description THE SOVEREIGN AUTHORITY SENSOR (SSOT)
   * [PROTOCOL 30]: Enforced Master Veto Override via securityLevel reactor.
   */
  const checkPermission = useCallback((permissionKey: string): boolean => {
    if (securityLevel === 'MASTER') return true;
    if (!profile) return false;
    if (profile.role === 'owner') return true;
    return !!(profile?.permissions as any)?.[permissionKey];
  }, [profile, securityLevel]);

  useEffect(() => {
    if (unsubscribeProfile.current) unsubscribeProfile.current();

    if (isUserLoading) {
      setPulseStatus('BOOTING');
      return;
    }

    if (!user) {
      setProfile(null);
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
        console.warn("[Pulse Artery] Rupture detected:", error.message);
        setProfileError(error);
        setPulseStatus('ERR_RUPTURE');
      }
    );

    return () => {
      if (unsubscribeProfile.current) unsubscribeProfile.current();
    };
  }, [userProfileRef, isUserLoading, user, auth]);

  return {
    user,
    profile,
    pulseStatus,
    securityLevel,
    isMaster,
    isLoading: pulseStatus === 'BOOTING' || pulseStatus === 'IDENTIFIED',
    error: userError || profileError,
    userProfileRef,
    checkPermission
  };
}
