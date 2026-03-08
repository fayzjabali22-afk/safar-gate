'use client';

import React, { useState, useEffect } from 'react';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { AskAiTrigger } from '@/components/ai/ask-ai-trigger';

/**
 * @file src/components/layout/app-providers.tsx
 * @description THE REINFORCED STABLE WRAPPER (SC-806 - V2.4)
 * [SC-806]: Injected Mounting Shield to prevent Firebase Context Loss errors.
 * Ensures the app only renders once the client environment is stable.
 */

export default function AppProviders({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // [PROTOCOL 20]: Prevent "Firebase core services not available" during hydration/HMR
  if (!mounted) return null;

  return (
    <FirebaseClientProvider>
      {children}
      <AskAiTrigger />
      <Toaster />
    </FirebaseClientProvider>
  );
}
