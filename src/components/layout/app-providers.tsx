'use client';

import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase';
import React from 'react';
import { AskAiTrigger } from '@/components/ai/ask-ai-trigger';
import InstallPrompt from '@/components/install-prompt';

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

    