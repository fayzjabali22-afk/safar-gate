'use client';

import React, { useState, useEffect } from 'react';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { AskAiTrigger } from '@/components/ai/ask-ai-trigger';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';

/**
 * @file src/components/layout/app-providers.tsx
 * @description THE REINFORCED STABLE WRAPPER (V4.0 - ULTIMATE SEAL)
 * [SCR-074]: Hardened Provider order to ensure ErrorListener is primed.
 */

export default function AppProviders({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <FirebaseClientProvider>
      <FirebaseErrorListener />
      {children}
      <AskAiTrigger />
      <Toaster />
    </FirebaseClientProvider>
  );
}
