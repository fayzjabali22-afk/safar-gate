'use client';

import React, { type ReactNode } from 'react';
import { FirebaseProvider } from './provider';

/**
 * @file src/firebase/client-provider.tsx
 * @description THE SOVEREIGN ENTRANCE (CLEANSED - SC-486)
 * A pure wrapper to ensure client-side initialization.
 */

export function FirebaseClientProvider({ children }: { children: ReactNode }) {
  return (
    <FirebaseProvider>
      {children}
    </FirebaseProvider>
  );
}
