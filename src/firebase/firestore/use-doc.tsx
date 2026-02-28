'use client';
    
import { useState, useEffect, useRef } from 'react';
import {
  DocumentReference,
  onSnapshot,
  type DocumentData,
  FirestoreError,
  DocumentSnapshot,
} from 'firebase/firestore';
import { useUser } from '../provider';
import { errorEmitter } from '../error-emitter';
import { FirestorePermissionError } from '../errors';

type WithId<T> = T & { id: string };

export interface UseDocResult<T> {
  data: WithId<T> | null;
  isLoading: boolean;
  error: FirestoreError | Error | null;
}

/**
 * @hook useDoc
 * @description REAL-TIME DOCUMENT SENSOR (STERILIZED - SC-487)
 * Listens to a document. Suppresses reads until Auth is stabilized to prevent "Sensor Rebellion".
 */
export function useDoc<T = any>(
  docRef: DocumentReference<DocumentData> | null | undefined,
): UseDocResult<T> {
  const [data, setData] = useState<WithId<T> | null>(null);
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

    // CRITICAL: Prevent network chattiness and permission errors during Auth stabilization
    if (isUserLoading) {
      setIsLoading(true);
      return;
    }

    if (!docRef) {
      setData(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    const unsubscribe = onSnapshot(
      docRef,
      (snapshot: DocumentSnapshot<DocumentData>) => {
        if (snapshot.exists()) {
          setData({ ...(snapshot.data() as T), id: snapshot.id } as WithId<T>);
        } else {
          setData(null);
        }
        setIsLoading(false);
      },
      (err: FirestoreError) => {
        if (err.code === 'permission-denied') {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            operation: 'get',
            path: docRef.path,
          }));
        } else {
          setError(err);
        }
        setData(null); 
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
  }, [docRef?.path, isUserLoading]);

  return { data, isLoading, error };
}
