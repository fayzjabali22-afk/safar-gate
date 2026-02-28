'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useUser, useFirestore } from '@/firebase/provider';
import { doc, onSnapshot, type DocumentReference, type DocumentData } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';

/**
 * @hook useUserProfile
 * @description THE SOVEREIGN IDENTITY SENSOR (SC-481)
 * Optimized to prevent redundant listeners and infinite loading loops.
 */
export function useUserProfile() {
  const { user, isUserLoading, userError } = useUser();
  const firestore = useFirestore();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<Error | null>(null);
  
  // Use a ref to strictly track the active subscription and prevent ghost listeners
  const unsubscribeRef = useRef<(() => void) | null>(null);

  const userProfileRef = useMemo<DocumentReference<DocumentData> | null>(() => {
    if (user && firestore) {
      return doc(firestore, 'users', user.uid);
    }
    return null;
  }, [user?.uid, !!firestore]); // Only recompute if UID or firestore instance actually changes

  useEffect(() => {
    // 1. Cleanup previous listener before establishing a new one
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }

    // 2. Wait for auth stability
    if (isUserLoading) {
      return;
    }

    if (!userProfileRef) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);

    try {
      const unsubscribe = onSnapshot(
        userProfileRef,
        (docSnapshot) => {
          if (docSnapshot.exists()) {
            setProfile({ id: docSnapshot.id, ...docSnapshot.data() } as UserProfile);
          } else {
            setProfile(null);
          }
          setProfileLoading(false);
          setProfileError(null);
        },
        (error) => {
          // Protocol 20: Explicit Error Reporting
          if (error.code !== 'permission-denied') {
            console.error("[useUserProfile] Snapshot Error:", error);
            setProfileError(error);
          }
          setProfile(null);
          setProfileLoading(false);
        }
      );

      unsubscribeRef.current = unsubscribe;
    } catch (e: any) {
      console.error("[useUserProfile] Setup Error:", e);
      setProfileLoading(false);
    }

    // 3. Final Cleanup on Unmount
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
