
'use client';

/**
 * @file src/firebase/client-provider.tsx
 * @description FIREBASE CONTEXT INJECTOR [RESTORED CMD-341]
 * Correctly imports from provider.tsx to ensure stable initialization.
 */

import React, { useMemo, type ReactNode } from 'react';
import { FirebaseProvider, initializeFirebase } from './provider';

interface FirebaseClientProviderProps {
  children: ReactNode;
}

export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  // Initialize services once on the client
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
