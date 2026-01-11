'use client';

import { useUser, useFirestore, useDoc } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';
import { useMemo } from 'react';

/**
 * Hook to get the full user profile data from Firestore.
 * It combines the auth user from `useUser` with their corresponding
 * document in the 'users' collection.
 *
 * SOVEREIGN FIX (Order 21): Correctly calculates the final loading state.
 */
export function useUserProfile() {
  const { user, isUserLoading: isAuthLoading, userError } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemo(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user?.uid]);

  const {
    data: profileData,
    isLoading: isProfileLoading,
    error: profileError,
  } = useDoc<UserProfile>(userProfileRef);

  // The final, definitive loading state.
  // We are loading if:
  // 1. Firebase Auth is still checking the user.
  // 2. Auth is done, we HAVE a user, but we are still waiting for their Firestore profile to load.
  const isLoading = isAuthLoading || (!!user && isProfileLoading);


  return {
    user,
    profile: profileData,
    isLoading, // Use the corrected loading state
    error: userError || profileError,
    userProfileRef,
  };
}
