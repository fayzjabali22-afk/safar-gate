'use client';

import { ReactNode } from 'react';
import { AppLayout } from '@/components/app-layout';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Cloud } from 'lucide-react';

/**
 * @layout AgentLayout
 * @description THE REINFORCED SOVEREIGN SHELL (STERILIZED - SCR-815 V1.0)
 * [SCR-815 V1.0]: Scroll Rupture Fix. Injected a scrolling container (Artificial Lung)
 * to allow vertical overflow while enforcing horizontal CSS Freeze.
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

  // [PROTOCOL 14 & 100]: Surgical Injection of the Scrollable Container
  return (
    <AppLayout 
        profile={profile} 
        user={user} 
        isEngaged={isEngaged} 
        engagementType={engagementType}
    >
      {/* [SCR-815 V1.0] The Artificial Lung (Scroll Container):
        - h-[100dvh]: Takes full dynamic viewport height.
        - overflow-y-auto: Unlocks vertical scrolling.
        - overflow-x-hidden: Strict enforcement of Article 6 (No lateral scrolling).
        - pb-24: Bottom padding to protect elements from mobile screen edges.
      */}
      <div className="h-[100dvh] w-full overflow-y-auto overflow-x-hidden pb-24 scroll-smooth">
        {children}
      </div>
    </AppLayout>
  );
}
