'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useUser, useFirestore } from '@/firebase/provider';
import { doc, onSnapshot, type DocumentReference, type DocumentData } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';

/**
 * @hook useUserProfile
 * @description THE SOVEREIGN IDENTITY SENSOR (STERILIZED - SC-482)
 */
export function useUserProfile() {
  const { user, isUserLoading, userError } = useUser();
  const firestore = useFirestore();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<Error | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  const userProfileRef = useMemo<DocumentReference<DocumentData> | null>(() => {
    if (user && firestore) {
      return doc(firestore, 'users', user.uid);
    }
    return null;
  }, [user?.uid, !!firestore]);

  useEffect(() => {
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }

    if (isUserLoading) return;

    if (!userProfileRef) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);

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
        if (error.code !== 'permission-denied') {
          console.error("[useUserProfile] Snapshot Error:", error);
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
