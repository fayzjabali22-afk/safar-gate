'use client';

import { ReactNode } from 'react';
import { AppLayout } from '@/components/app-layout';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Cloud, ShieldAlert, ArrowRight, Terminal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

/**
 * @layout AgentLayout
 * @description THE REINFORCED SOVEREIGN SHELL (STERILIZED - V9.4 - TOUCH LIBERATED)
 * [V9.4]: Applied SCR-825: Mobile Touch-Pan Liberation. 
 * Forced vertical scroll recognition for mobile browsers via touch-pan-y and Webkit-scrolling.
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
        className="min-h-screen w-full bg-background relative flex flex-col overflow-y-auto touch-pan-y overscroll-y-contain"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {/* Visual Cue for the Master */}
        <div className="bg-orange-600/10 border-b border-orange-600/20 py-1.5 px-4 flex items-center justify-center gap-2 sticky top-0 z-[60] backdrop-blur-md">
            <Terminal className="h-3 w-3 text-orange-600" />
            <span className="text-[9px] font-black uppercase text-orange-600 tracking-widest">Sovereign Developer Mode: Layout Shield Active</span>
        </div>
        <main className="flex-1 w-full pb-32">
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
      {/* [SCR-825 V1.0] THE TOUCH-PAN LIBERATION (فك الاختناق اللمسي) */}
      <div 
        className="w-full relative pb-32 overflow-y-auto overflow-x-hidden touch-pan-y overscroll-y-contain"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <div className="min-h-full w-full">
            {children}
        </div>
      </div>
    </AppLayout>
  );
}
