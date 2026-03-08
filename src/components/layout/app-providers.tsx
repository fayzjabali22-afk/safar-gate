'use client';

import React from 'react';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { AskAiTrigger } from '@/components/ai/ask-ai-trigger';

/**
 * @file src/components/layout/app-providers.tsx
 * @description THE GLOBAL WRAPPER (STERILIZED - SC-487)
 * Orchestrates pure providers and global UI listeners.
 * Fixed: Replaced FirebaseProvider with FirebaseClientProvider to ensure SDK initialization.
 */

export default function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseClientProvider>
      {children}
      <AskAiTrigger />
      <Toaster />
    </FirebaseClientProvider>
  );
}
