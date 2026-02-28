'use client';

import React, { type ReactNode } from 'react';
import { FirebaseProvider } from './provider';

/**
 * @file src/firebase/client-provider.tsx
 * @description THE COMPOUND PROVIDER
 * Simplified wrapper for layout injection.
 */

export function FirebaseClientProvider({ children }: { children: ReactNode }) {
  return <FirebaseProvider>{children}</FirebaseProvider>;
}
