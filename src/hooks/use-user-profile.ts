'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useUser, useFirebase } from '@/firebase/provider';
import { doc, onSnapshot, type DocumentReference, type DocumentData } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';

/**
 * @hook useUserProfile
 * @description THE SOVEREIGN IDENTITY SENSOR (ARTERIAL VERSION - SC-498)
 * Optimized to prevent "State Loss" during rapid navigation.
 */
export function useUserProfile() {
  const { user, isUserLoading, userError } = useUser();
  const { firestore } = useFirebase();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<Error | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  // Memoize the reference to prevent arterial flicker
  const userProfileRef = useMemo<DocumentReference<DocumentData> | null>(() => {
    if (user?.uid && firestore) {
      return doc(firestore, 'users', user.uid);
    }
    return null;
  }, [user?.uid, !!firestore]);

  useEffect(() => {
    // Kill existing pulse before establishing new one
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }

    // Guard: Wait for Auth stability
    if (isUserLoading) {
      setProfileLoading(true);
      return;
    }

    if (!userProfileRef) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    // Arterial Connection Establish
    const unsubscribe = onSnapshot(
      userProfileRef,
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          setProfile({ id: docSnapshot.id, ...docSnapshot.data() } as UserProfile);
        } else {
          setProfile(null);
        }
        setProfileLoading(false);
      },
      (error) => {
        // Suppress benign permission flickers during auth transitions
        if (error.code !== 'permission-denied') {
          console.error("[useUserProfile] Arterial Rupture:", error);
          setProfileError(error);
        }
        setProfileLoading(false);
      }
    );
    unsubscribeRef.current = unsubscribe;

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [userProfileRef, isUserLoading]);

  return {
    user,
    profile,
    userProfileRef,
    isLoading: isUserLoading || profileLoading,
    error: userError || profileError,
  };
}
