'use client';

/**
 * @file src/firebase/client-provider.tsx
 * @description FIREBASE CONTEXT INJECTOR [STERILIZED CMD-336]
 * Fixed: Circular dependency broken by importing initializeFirebase directly from provider.
 */

import React, { useMemo, type ReactNode } from 'react';
import { FirebaseProvider, initializeFirebase } from './provider';

interface FirebaseClientProviderProps {
  children: ReactNode;
}

export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  const firebaseServices = useMemo(() => {
    return initializeFirebase();
  }, []);

  return (
    <FirebaseProvider
      firebaseApp={firebaseServices.firebaseApp}
      auth={firebaseServices.auth}
      firestore={firebaseServices.firestore}
      functions={firebaseServices.functions}
    >
      {children}
    </FirebaseProvider>
  );
}
