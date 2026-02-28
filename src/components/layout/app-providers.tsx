'use client';

import React from 'react';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { AskAiTrigger } from '@/components/ai/ask-ai-trigger';

/**
 * @file src/components/layout/app-providers.tsx
 * @description THE GLOBAL WRAPPER (REPAIRED - SC-486)
 * Direct path imports used to ensure component resolution and bypass barrel issues.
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
