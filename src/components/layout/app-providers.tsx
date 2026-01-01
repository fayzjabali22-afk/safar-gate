'use client';

import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase';
import InstallPrompt from '@/components/install-prompt';
import { AskAiTrigger } from '@/components/ai/ask-ai-trigger';
import React from 'react';

// هذا المكون يعمل كغلاف للمكونات التي تحتاج للتفاعل بالمتصفح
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
