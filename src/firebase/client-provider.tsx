'use client';

import React, { type ReactNode } from 'react';
import { FirebaseProvider } from './provider';

/**
 * @file src/firebase/client-provider.tsx
 * @description THE SOVEREIGN ENTRANCE
 */

export function FirebaseClientProvider({ children }: { children: ReactNode }) {
  return (
    <FirebaseProvider>
      {children}
    </FirebaseProvider>
  );
}
