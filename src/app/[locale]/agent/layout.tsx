
'use client';

import { ReactNode } from 'react';
import { AppLayout } from '@/components/app-layout';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Cloud, ShieldAlert, ArrowRight, Terminal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

/**
 * @layout AgentLayout
 * @description THE REINFORCED SOVEREIGN SHELL (STERILIZED - V9.5 - ABSOLUTE SCROLL LOCKDOWN)
 * [V9.5]: Applied SCR-826: Absolute Scroll Constraint & Lateral Lockdown.
 * Added strict height constraints (h-full max-h-[100dvh]) to force internal overflow for touch-pan-y.
 * Added max-w-full and overflow-x-hidden to permanently execute horizontal scrolling.
 * Protocol 16: Zero dead code. Protocol 30: Backend-First Guard.
 */
export default function AgentLayout({ children }: { children: ReactNode }) {
  const { profile, user, isUserLoading, isLoading, engagementType, isEngaged, securityLevel } = useUserProfile();
  const router = useRouter();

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

  // [SCR-821] GOD MODE BYPASS: If Master (Fayz), avoid AppLayout to kill the "trips list" crash
  if (securityLevel === 'MASTER') {
    return (
      <div 
        /* [SCR-826] h-[100dvh] and w-full max-w-[100vw] force the exact screen size to enable vertical swipe */
        className="h-[100dvh] w-full max-w-[100vw] bg-background relative flex flex-col overflow-y-auto overflow-x-hidden touch-pan-y overscroll-y-contain"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {/* Visual Cue for the Master */}
        <div className="bg-orange-600/10 border-b border-orange-600/20 py-1.5 px-4 flex items-center justify-center gap-2 sticky top-0 z-[60] backdrop-blur-md shrink-0">
            <Terminal className="h-3 w-3 text-orange-600" />
            <span className="text-[9px] font-black uppercase text-orange-600 tracking-widest">Sovereign Developer Mode: Layout Shield Active</span>
        </div>
        <main className="flex-1 w-full max-w-[100vw] pb-32 overflow-x-hidden">
          {children}
        </main>
      </div>
    );
  }

  // [SCR-820] THE PRE-EMPTIVE SHIELD: For non-agents/non-masters
  const isAuthorized = profile?.role === 'agent' || securityLevel === 'ADMIN';

  if (!isAuthorized) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-8 text-center space-y-6" dir="rtl">
        <div className="p-6 bg-destructive/10 rounded-full border border-destructive/20">
          <ShieldAlert className="h-20 w-20 text-destructive animate-pulse" />
        </div>
        <div className="max-w-md space-y-3">
          <h2 className="text-3xl font-black text-foreground tracking-tighter">منطقة محظورة سيادياً</h2>
          <p className="text-muted-foreground font-bold leading-relaxed">
            عذراً، محاولة الدخول إلى سحاب الوكيل مرفوضة من قبل حرس الحدود. حسابك لا يمتلك الختم الرقمي اللازم للعبور.
          </p>
        </div>
        <Button variant="outline" className="gap-2 rounded-2xl h-12 px-8 font-black shadow-lg" onClick={() => router.push('/')}>
          <ArrowRight className="h-4 w-4" /> العودة للساحة العامة
        </Button>
      </div>
    );
  }

  return (
    <AppLayout 
        profile={profile} 
        user={user} 
        isEngaged={isEngaged} 
        engagementType={engagementType}
    >
      {/* [SCR-826 V1.0] THE ABSOLUTE SCROLL CONSTRAINT 
          Added `h-full max-h-[100dvh]` to force the internal overflow logic to trigger.
          Added `max-w-full overflow-x-hidden` to completely execute any lateral (horizontal) bleeding.
      */}
      <div 
        className="h-full max-h-[100dvh] w-full max-w-full relative pb-32 overflow-y-auto overflow-x-hidden touch-pan-y overscroll-y-contain"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <div className="min-h-full w-full max-w-full overflow-x-hidden">
            {children}
        </div>
      </div>
    </AppLayout>
  );
}
