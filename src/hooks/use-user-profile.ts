'use client';

import { useState, useEffect, useMemo } from 'react';
import { useFirestore } from '@/firebase';
import { doc, onSnapshot, type DocumentReference, type DocumentData } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';

/**
 * @hook useUserProfile
 * @description SOVEREIGN USER BRAIN [STERILIZED CMD-338]
 * Features:
 * - Offline First: Serves cached data immediately using includeMetadataChanges.
 * - Anti-Flicker: Prevents resetting loading state if local data exists.
 * - Protocol 88: Optimized sync to reduce redundant network usage.
 */
export function useUserProfile(uid?: string | null) {
  const firestore = useFirestore();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  const userProfileRef = useMemo<DocumentReference<DocumentData> | null>(() => {
    if (uid && firestore) {
      return doc(firestore, 'users', uid);
    }
    return null;
  }, [uid, firestore]);

  useEffect(() => {
    if (!userProfileRef) {
      setProfile(null);
      setLoading(false);
      return;
    }

    // Protocol 13: Avoid triggering loader if we already have a profile instance (Anti-Flicker)
    if (!profile) setLoading(true);

    // Protocol 88: Use metadata changes to catch cache snapshots immediately
    const unsubscribe = onSnapshot(userProfileRef, { includeMetadataChanges: true }, 
      (docSnap) => {
        if (docSnap.exists()) {
          // Atomic Update: Serves data from Cache first, then updates from Server silently
          setProfile({ id: docSnap.id, ...docSnap.data() } as UserProfile);
          
          // Release UI lock as soon as any data (Cache or Server) is available
          setLoading(false);
        } else if (!docSnap.metadata.fromCache) {
          // Guard: Only set null if SERVER confirms document non-existence
          setProfile(null);
          setLoading(false);
        }
      },
      (err) => {
        console.error("Profile sync error [CMD-338]:", err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [userProfileRef]);

  return { profile, loading, error, userProfileRef };
}
