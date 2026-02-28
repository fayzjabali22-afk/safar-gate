'use client';

import React, { createContext, useContext, useMemo, useState, useEffect, type ReactNode } from 'react';
import { onAuthStateChanged, type User, type Auth } from 'firebase/auth';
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
 * @description THE CENTRAL DISPATCHER (DIAMOND STERILIZED - SC-487)
 * Centralized state for Auth and Services. Prevents Hook-Provider Desync.
 * This is the ONLY source of truth for the Firebase context.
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
    // Protocol 88: Single listener for Auth state
    const unsubscribe = onAuthStateChanged(
      authInstance,
      (user) => {
        setUserState({ user, loading: false, error: null });
      },
      (error) => {
        console.error('[FirebaseProvider] Auth Failure:', error);
        setUserState({ user: null, loading: false, error });
      }
    );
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
