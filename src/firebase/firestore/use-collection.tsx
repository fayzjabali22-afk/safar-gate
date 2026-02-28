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
 * Listens to a collection. Inhibits reads until auth is stabilized.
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
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }

    // Protocol 88: Prevent Network Chattiness during Auth stabilization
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
        if (err.code === 'permission-denied') {
          console.warn('[useCollection] Permission denied. Throttling.');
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
