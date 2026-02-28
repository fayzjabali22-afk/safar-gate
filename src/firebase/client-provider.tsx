'use client';

import React, { type ReactNode } from 'react';
import { FirebaseProvider } from './provider';

/**
 * @file src/firebase/client-provider.tsx
 * @description STERILIZED BRIDGE (SC-487)
 * Pure re-export wrapper to maintain architectural compatibility without overhead.
 */

export function FirebaseClientProvider({ children }: { children: ReactNode }) {
  return (
    <FirebaseProvider>
      {children}
    </FirebaseProvider>
  );
}
