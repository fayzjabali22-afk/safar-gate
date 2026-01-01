'use client';

import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase';
import InstallPrompt from '@/components/install-prompt';
import { AskAiTrigger } from '@/components/ai/ask-ai-trigger';
import React from 'react';

// This component acts as a wrapper for components that need to interact with the browser.
export default function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseClientProvider>
      {children}
      <InstallPrompt />
      <AskAiTrigger />
      <Toaster />
    </FirebaseClientProvider>
  );
}
