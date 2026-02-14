'use client';

import { useState, useEffect, useMemo } from 'react';
import { useFirestore } from '@/firebase';
import { doc, onSnapshot, type DocumentReference, type DocumentData } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';

// [SC-275] Decoupled Hook: Now accepts uid as an argument
// Protocol 88: No internal Auth calls. Pure Firestore logic.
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

    setLoading(true);
    const unsubscribe = onSnapshot(userProfileRef, 
      (docSnap) => {
        if (docSnap.exists()) {
          setProfile({ id: docSnap.id, ...docSnap.data() } as UserProfile);
        } else {
          setProfile(null); // User document might not exist yet
        }
        setLoading(false);
      },
      (err) => {
        console.error("Error fetching user profile:", err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [userProfileRef]);

  return { profile, loading, error, userProfileRef };
}
