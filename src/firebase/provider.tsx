'use client';

import React, { createContext, useContext, useMemo, useState, useEffect, type ReactNode } from 'react';
import { onIdTokenChanged, type User, type Auth } from 'firebase/auth';
import { type Firestore } from 'firebase/firestore';
import { type Functions } from 'firebase/functions';
import { type FirebaseStorage } from 'firebase/storage';
import { type FirebaseApp } from 'firebase/app';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';
import { 
  auth as authInstance, 
  firestore as firestoreInstance, 
  functions as functionsInstance, 
  storage as storageInstance, 
  firebaseApp as appInstance 
} from './core';

/**
 * @file src/firebase/provider.tsx
 * @description THE REINFORCED SOVEREIGN DISPATCHER (DIAMOND SYNC - SC-675)
 * [SC-675]: Reinforced Synchronization Protocol.
 * Neutralized "Clock Skew" by forcing atomic token sync and state-locked cookie welding.
 * Protocol 30: Absolute Authority via Secure Cookies.
 */

interface FirebaseContextState {
  firebaseApp: FirebaseApp;
  firestore: Firestore;
  auth: Auth;
  functions: Functions;
  storage: FirebaseStorage;
  user: User | null;
  isUserLoading: boolean;
  userError: Error | null;
}

const FirebaseContext = createContext<FirebaseContextState | undefined>(undefined);

export const FirebaseProvider = ({ children }: { children: ReactNode }) => {
  const [userState, setUserState] = useState<{ user: User | null; loading: boolean; error: Error | null }>({
    user: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    // [SC-675] DIAMOND SYNC: Enforcing Zero-Drift via Atomic Token Refresh
    const unsubscribe = onIdTokenChanged(authInstance, async (user) => {
      if (user) {
        try {
          // Force fresh token from Google's servers to bypass local clock skew
          const token = await user.getIdToken(true);
          
          // Protocol 30: Welding the session to a highly-secure, synchronized cookie
          // We set max-age to 3600 (1 hour) matching Firebase's default token life
          document.cookie = `__session=${token}; path=/; max-age=3600; SameSite=Strict; Secure`;
          
          setUserState({ user, loading: false, error: null });
        } catch (error: any) {
          console.error('[Sovereign Sync] Atomic Welding Failed:', error);
          setUserState({ user, loading: false, error });
        }
      } else {
        // Purging the session on logout to prevent ghost access
        document.cookie = `__session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict; Secure`;
        setUserState({ user: null, loading: false, error: null });
      }
    });
    return () => unsubscribe();
  }, []);

  const value = useMemo(() => ({
    firebaseApp: appInstance,
    firestore: firestoreInstance,
    auth: authInstance,
    functions: functionsInstance,
    storage: storageInstance,
    user: userState.user,
    isUserLoading: userState.loading,
    userError: userState.error,
  }), [userState]);

  return (
    <FirebaseContext.Provider value={value}>
      <FirebaseErrorListener />
      {children}
    </FirebaseContext.Provider>
  );
};

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (!context) throw new Error('useFirebase must be used within FirebaseProvider');
  return context;
};

export const useAuth = () => useFirebase().auth;
export const useFirestore = () => useFirebase().firestore;
export const useFunctions = () => useFirebase().functions;
export const useStorage = () => useFirebase().storage;
export const useFirebaseApp = () => useFirebase().firebaseApp;
export const useUser = () => {
  const { user, isUserLoading, userError } = useFirebase();
  return { user, isUserLoading, userError };
};
