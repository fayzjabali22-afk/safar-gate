'use client';

import React, { type ReactNode } from 'react';
import { FirebaseProvider } from './provider';

/**
 * @file src/firebase/client-provider.tsx
 * @description STERILIZED BRIDGE (SC-487)
 * Maintains architectural compatibility while ensuring single initialization.
 * Proxies to the main FirebaseProvider.
 */

export function FirebaseClientProvider({ children }: { children: ReactNode }) {
  return (
    <FirebaseProvider>
      {children}
    </FirebaseProvider>
  );
}
