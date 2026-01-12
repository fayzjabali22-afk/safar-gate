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
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/** Utility type to add an 'id' field to a given type T. */
export type WithId<T> = T & { id: string };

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
 * * SOVEREIGN UPDATE (Protocol 88 & Isolation):
 * * 1. Waits for Auth initialization.
 * * 2. PERFORMS PRE-EMPTIVE CHECK: Blocks queries to protected paths (like 'users') 
 * * if no user is logged in, preventing Resource Waste and Permission Errors.
 */
export function useCollection<T = any>(
    targetRefOrQuery: CollectionReference<DocumentData> | Query<DocumentData>  | null | undefined,
): UseCollectionResult<T> {
  type ResultItemType = WithId<T>;
  type StateDataType = ResultItemType[] | null;

  const [data, setData] = useState<StateDataType>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<FirestoreError | Error | null>(null);
  
  // Auth Settlement State
  const [isAuthSettled, setIsAuthSettled] = useState(false);

  // 1. Auth Gate: Ensure we know who the user is before doing anything.
  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, () => {
        setIsAuthSettled(true);
    });
    return () => unsubscribe();
  }, []);

  // 2. Data Subscription with Pre-emptive Protection
  useEffect(() => {
    // GATEKEEPER 1: Wait for Auth to settle.
    if (!isAuthSettled) {
        return; 
    }

    let unsubscribe: (() => void) | null = null;
    const auth = getAuth();

    if (!targetRefOrQuery) {
      setData(null);
      setIsLoading(false);
      setError(null);
    } else {
        // --- PROTOCOL 88: PRE-EMPTIVE ISOLATION ---
        // Extract path specifically to check for security violations BEFORE they happen.
        const rawQuery = targetRefOrQuery as InternalQuery;
        const path = rawQuery?._query?.path?.canonicalString() || '';
        
        // CRITICAL CHECK: If targeting 'users' (or other strictly protected paths)
        // and there is NO signed-in user, DO NOT EXECUTE.
        // This prevents the "Runtime FirebaseError" at line 106 entirely.
        if (!auth.currentUser && (path.includes('users') || path.includes('admins'))) {
            // Treat as "No Data Available" for guests, not an error.
            setData(null);
            setIsLoading(false);
            setError(null);
            return; // ABORT EXECUTION
        }
        // ------------------------------------------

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
            const errorPath = (targetRefOrQuery as InternalQuery)?._query?.path?.canonicalString() || '[unknown path]';
            
            // --- SOVEREIGN FIX START ---
            // Differentiate between permission errors and other Firestore errors.
            if (err.code === 'permission-denied') {
                const contextualError = new FirestorePermissionError({
                    operation: 'list',
                    path: errorPath,
                });

                console.error(`[Firestore Permission Error] on: ${errorPath}`, err);
                
                setError(contextualError);
                errorEmitter.emit('permission-error', contextualError);

            } else {
                // For other errors (like missing index), throw the original error.
                console.error(`[Firestore Query Error] on: ${errorPath}`, err);
                setError(err);
            }
            // --- SOVEREIGN FIX END ---
            
            setData(null);
            setIsLoading(false);
          }
        );
    }

    return () => {
        if (unsubscribe) {
          unsubscribe();
        }
    };
  }, [targetRefOrQuery, isAuthSettled]); 
  
  return { data, isLoading, error };
}
