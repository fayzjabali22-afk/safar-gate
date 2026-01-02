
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
import { getAuth, onAuthStateChanged } from 'firebase/auth'; // استدعاء أدوات مراقبة حالة المصادقة
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/** Utility type to add an 'id' field to a given type T. */
export type WithId<T> = T & { id: string };

/**
 * Interface for the return value of the useCollection hook.
 */
export interface UseCollectionResult<T> {
  data: WithId<T>[] | null;
  isLoading: boolean;
  error: FirestoreError | Error | null;
}

export interface InternalQuery extends Query<DocumentData> {
  _query: {
    path: {
      canonicalString(): string;
      toString(): string;
    }
  }
}

/**
 * React hook to subscribe to a Firestore collection or query in real-time.
 * * SOVEREIGN UPDATE (Root Cause Fix):
 * * Now implements an "Auth Gate" ensuring no queries are executed 
 * * until the Authentication SDK has fully initialized its first state.
 */
export function useCollection<T = any>(
    targetRefOrQuery: CollectionReference<DocumentData> | Query<DocumentData>  | null | undefined,
): UseCollectionResult<T> {
  type ResultItemType = WithId<T>;
  type StateDataType = ResultItemType[] | null;

  const [data, setData] = useState<StateDataType>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<FirestoreError | Error | null>(null);
  
  // State to track if Auth has finished its initial handshake
  const [isAuthSettled, setIsAuthSettled] = useState(false);

  // 1. First Effect: The Auth Gate
  // This ensures we strictly DO NOT process any queries until we know the user state.
  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, () => {
        // Once this callback fires for the first time, Auth is initialized (either logged in or out)
        setIsAuthSettled(true);
        // We only need to know it's settled once, so we can unsubscribe.
        unsubscribe();
    });
    return () => unsubscribe();
  }, []);

  // 2. Second Effect: The Data Subscription
  // Dependent on `isAuthSettled`. If Auth isn't settled, this effect won't execute the query logic.
  useEffect(() => {
    // GATEKEEPER: If auth hasn't settled, do nothing. Keep loading or wait.
    if (!isAuthSettled) {
        setIsLoading(true);
        return; 
    }

    let unsubscribe: (() => void) | null = null;

    if (!targetRefOrQuery) {
      setData(null);
      setIsLoading(false);
      setError(null);
    } else {
        setIsLoading(true);
        setError(null);
    
        unsubscribe = onSnapshot(
          targetRefOrQuery,
          (snapshot: QuerySnapshot<DocumentData>) => {
            const results: ResultItemType[] = [];
            for (const doc of snapshot.docs) {
              results.push({ ...(doc.data() as T), id: doc.id });
            }
            setData(results);
            setError(null);
            setIsLoading(false);
          },
          (err: FirestoreError) => {
            const path = (targetRefOrQuery as InternalQuery)?._query?.path?.canonicalString() || '[unknown path]';
            
            // Note: Now, real permission errors are real errors, because we waited for Auth.
            // If it fails now, it means the user genuinely doesn't have access, not that we were too fast.
            
            const contextualError = new FirestorePermissionError({
              operation: 'list',
              path: path,
            });

            console.error(`[Firestore Error] Permission denied on: ${path}`, err);
            
            setError(contextualError);
            setData(null);
            setIsLoading(false);
            
            // trigger global error propagation
            errorEmitter.emit('permission-error', contextualError);
          }
        );
    }

    return () => {
        if (unsubscribe) {
          unsubscribe();
        }
    };
  }, [targetRefOrQuery, isAuthSettled]); // Critical Dependency: isAuthSettled
  
  return { data, isLoading, error };
}

