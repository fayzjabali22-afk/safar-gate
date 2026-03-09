'use client';

import { ReactNode } from 'react';
import { AppLayout } from '@/components/app-layout';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Loader2, Cloud } from 'lucide-react';

/**
 * @layout AgentLayout
 * @description THE REINFORCED SOVEREIGN SHELL (STERILIZED - SCR-812)
 * [SCR-812]: Rebuilt from ashes to prevent White Screen of Death (WSOD).
 * Protocol 16: Zero dead code. Ensures identity pulse before rendering.
 */
export default function AgentLayout({ children }: { children: ReactNode }) {
  const { profile, user, isUserLoading, isLoading, engagementType, isEngaged } = useUserProfile();

  if (isUserLoading || isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-4 text-center">
            <Cloud className="h-12 w-12 text-primary animate-pulse" />
            <p className="text-primary font-mono text-[10px] uppercase tracking-[0.3em] animate-pulse">Initializing Agent Cloud...</p>
        </div>
      </div>
    );
  }

  // [PROTOCOL 16]: Pass the stable pulse to the App Shell
  return (
    <AppLayout 
        profile={profile} 
        user={user} 
        isEngaged={isEngaged} 
        engagementType={engagementType}
    >
      {children}
    </AppLayout>
  );
}
