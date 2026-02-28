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
 * @description REAL-TIME COLLECTION SENSOR (DIAMOND STERILIZED - SC-487)
 * Listens to a Firestore collection or query. 
 * Prevents "Hook-Provider Desync" by respecting the centralized isUserLoading state.
 */
export function useCollection<T = any>(
   targetRefOrQuery: CollectionReference<DocumentData> | Query<DocumentData>  | null | undefined,
): UseCollectionResult<T> {
  const [data, setData] = useState<WithId<T>[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<FirestoreError | Error | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  
  const { isUserLoading } = useUser();

  useEffect(() => {
    // 1. Immediate Cleanup
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }

    // 2. DESYNC GUARD: Wait for auth stabilization
    if (isUserLoading) {
      setIsLoading(true);
      return;
    }
    
    // 3. Parameter Guard
    if (!targetRefOrQuery) {
      setData(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    // 4. Sovereign Subscription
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
        if (err.code === 'permission-denied') {
          console.warn('[useCollection] Permission denied. Suppressing crash.');
          setData([]); 
        } else {
          console.error('[useCollection] Snapshot Error:', err);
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
