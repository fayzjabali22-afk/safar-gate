'use client';

import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useUser, useFirebase } from '@/firebase/provider';
import { doc, onSnapshot, type DocumentReference, type DocumentData } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import type { UserProfile } from '@/lib/data';

export type PulseStatus = 'BOOTING' | 'ANONYMOUS' | 'IDENTIFIED' | 'STABLE' | 'ERR_RUPTURE';

/**
 * @hook useUserProfile
 * @description THE REINFORCED SOVEREIGN PULSE ENGINE (DIAMOND STERILIZED - SC-806 V3.2 - SEALED)
 * [SC-806 V3.2]: Consolidated Owner/Master override for absolute logic immunity.
 * Protocol 16: useCallback Sterilization for checkPermission.
 */
export function useUserProfile() {
  const { user, isUserLoading, userError } = useUser();
  const { firestore, auth } = useFirebase();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [pulseStatus, setPulseStatus] = useState<PulseStatus>('BOOTING');
  const [profileError, setProfileError] = useState<Error | null>(null);
  
  const unsubscribeProfile = useRef<(() => void) | null>(null);

  const userProfileRef = useMemo<DocumentReference<DocumentData> | null>(() => {
    if (user?.uid && firestore) {
      return doc(firestore, 'users', user.uid);
    }
    return null;
  }, [user?.uid, !!firestore]);

  /**
   * @function checkPermission
   * @description THE SOVEREIGN AUTHORITY SENSOR (SSOT)
   * [PROTOCOL 30]: Injected DNA Override for Master Email.
   * [SC-806 V3.2]: Explicitly grants full access to Owner role and Master Email.
   */
  const checkPermission = useCallback((permissionKey: string): boolean => {
    if (!profile && !user) return false;
    
    // [VETO OVERRIDE]: The Master and Owners bypass all granular checks
    const isMaster = user?.email?.toLowerCase() === 'fayz@safar.com';
    const isOwner = profile?.role === 'owner' || isMaster;
    
    if (isOwner) return true;
    
    // For other staff, check specific permission flags
    return !!(profile?.permissions as any)?.[permissionKey];
  }, [profile, user]);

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
          
          // Security Kill-switch for Banned users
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

  return {
    user,
    profile,
    pulseStatus,
    isLoading: pulseStatus === 'BOOTING' || pulseStatus === 'IDENTIFIED',
    error: userError || profileError,
    userProfileRef,
    checkPermission
  };
}
