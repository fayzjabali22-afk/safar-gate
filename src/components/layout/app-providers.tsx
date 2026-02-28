'use client';

import React from 'react';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase';
import { AskAiTrigger } from '@/components/ai/ask-ai-trigger';

/**
 * @file src/components/layout/app-providers.tsx
 * @description THE GLOBAL WRAPPER
 * Cleaned imports to ensure the Firebase bundle is loaded correctly.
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
