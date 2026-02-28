'use client';

import React from 'react';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseProvider } from '@/firebase/provider';
import { AskAiTrigger } from '@/components/ai/ask-ai-trigger';

/**
 * @file src/components/layout/app-providers.tsx
 * @description THE GLOBAL WRAPPER (STERILIZED - SC-487)
 * Orchestrates pure providers and global UI listeners.
 */

export default function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseProvider>
      {children}
      <AskAiTrigger />
      <Toaster />
    </FirebaseProvider>
  );
}
