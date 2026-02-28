'use client';

import React, { createContext, useContext, useMemo, useState, useEffect, type ReactNode } from 'react';
import { type FirebaseApp } from 'firebase/app';
import { type Firestore } from 'firebase/firestore';
import { type Functions } from 'firebase/functions';
import { type Auth, type User, onAuthStateChanged } from 'firebase/auth';
import { type FirebaseStorage } from 'firebase/storage';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';
import { getSdks } from './core';

/**
 * @file src/firebase/provider.tsx
 * @description THE SOVEREIGN BACKBONE (SC-482)
 * Centralized context for all Firebase services and Auth state.
 */

export interface FirebaseContextState {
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

export const FirebaseProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const sdks = useMemo(() => getSdks(), []);
  const [userState, setUserState] = useState<{ user: User | null; loading: boolean; error: Error | null }>({
    user: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      sdks.auth,
      (user) => setUserState({ user, loading: false, error: null }),
      (error) => setUserState({ user: null, loading: false, error })
    );
    return () => unsubscribe();
  }, [sdks.auth]);

  const value = useMemo(() => ({
    ...sdks,
    user: userState.user,
    isUserLoading: userState.loading,
    userError: userState.error,
  }), [sdks, userState]);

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
export const useUser = () => {
  const { user, isUserLoading, userError } = useFirebase();
  return { user, isUserLoading, userError };
};

// Re-exporting for AppProviders consistency
export const FirebaseClientProvider = FirebaseProvider;
