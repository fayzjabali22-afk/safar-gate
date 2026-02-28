'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Query,
  onSnapshot,
  type DocumentData,
  FirestoreError,
  QuerySnapshot,
  CollectionReference,
} from 'firebase/firestore';
import { useUser } from '../provider';

export type WithId<T> = T & { id: string };

export interface UseCollectionResult<T> {
  data: WithId<T>[] | null;
  isLoading: boolean;
  error: FirestoreError | Error | null;
}

/**
 * @hook useCollection
 * @description REAL-TIME COLLECTION SENSOR (STERILIZED - SC-487)
 * Listens to a collection. Inhibits reads until Auth is stabilized to prevent "Sensor Rebellion".
 */
export function useCollection<T = any>(
   targetRefOrQuery: CollectionReference<DocumentData> | Query<DocumentData>  | null | undefined,
): UseCollectionResult<T> {
  const [data, setData] = useState<WithId<T>[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<FirestoreError | Error | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  
  // Protocol 88 Guard: Access loading state from Provider directly
  const { isUserLoading } = useUser();

  useEffect(() => {
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }

    // CRITICAL: Prevent network chattiness and 403 loops during Auth stabilization
    if (isUserLoading) {
      setIsLoading(true);
      return;
    }
    
    if (!targetRefOrQuery) {
      setData(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    const unsubscribe = onSnapshot(
      targetRefOrQuery,
      (snapshot: QuerySnapshot<DocumentData>) => {
        const results: WithId<T>[] = [];
        snapshot.forEach((doc) => {
          results.push({ ...(doc.data() as T), id: doc.id });
        });
        setData(results);
        setIsLoading(false);
      },
      (err: FirestoreError) => {
        // Silently throttle permission denied during transitions
        if (err.code === 'permission-denied') {
          console.warn('[useCollection] Permission denied. Throttling sensor.');
          setData([]); 
        } else {
          setError(err);
        }
        setIsLoading(false);
      }
    );
    unsubscribeRef.current = unsubscribe;

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [targetRefOrQuery, isUserLoading]);

  return { data, isLoading, error };
}
