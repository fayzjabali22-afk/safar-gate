'use client';

import { ReactNode } from 'react';
import { AppLayout } from '@/components/app-layout';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Cloud, ShieldAlert, ArrowRight, Terminal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

/**
 * @layout AgentLayout
 * @description THE REINFORCED SOVEREIGN SHELL (STERILIZED - V12.0 - SCR-987)
 * [SCR-987]: Diamond Sterilized loading pulse. Eradicated shadow properties.
 * Protocol 16: Pure Shell. Protocol 30: Token Dictatorship.
 */
export default function AgentLayout({ children }: { children: ReactNode }) {
  const { profile, user, isLoading, engagementType, isEngaged, securityLevel, isMaster } = useUserProfile();
  const router = useRouter();

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-4 text-center">
            <Cloud className="h-12 w-12 text-primary animate-pulse" />
            <p className="text-primary font-mono text-[10px] uppercase tracking-[0.3em] animate-pulse">Initializing Agent Cloud...</p>
        </div>
      </div>
    );
  }

  if (securityLevel === 'MASTER') {
    return (
      <div className="h-[100dvh] w-full max-w-[100vw] bg-background relative flex flex-col overflow-x-hidden">
        <div className="bg-orange-600/10 border-b border-orange-600/20 py-1.5 px-4 flex items-center justify-center gap-2 sticky top-0 z-[60] backdrop-blur-md shrink-0">
            <Terminal className="h-3 w-3 text-orange-600" />
            <span className="text-[9px] font-black uppercase text-orange-600 tracking-widest">Sovereign Developer Mode: Layout Shield Active</span>
        </div>
        <main className="flex-1 w-full max-w-[100vw] pb-32 overflow-x-hidden overflow-y-auto">
          {children}
        </main>
      </div>
    );
  }

  // [SC-55] Unified Authorization Protocol: Agents and Master carry the Seal.
  const isAuthorized = profile?.role === 'agent' || isMaster;

  if (!isAuthorized) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-8 text-center space-y-6" dir="rtl">
        <div className="p-6 bg-destructive/10 rounded-full border border-destructive/20">
          <ShieldAlert className="h-20 w-20 text-destructive animate-pulse" />
        </div>
        <div className="max-w-md space-y-3">
          <h2 className="text-3xl font-black text-foreground tracking-tighter">منطقة محظورة سيادياً</h2>
          <p className="text-muted-foreground font-bold leading-relaxed">
            عذراً، محاولة الدخول إلى سحاب الوكيل مرفوضة من قبل حرس الحدود.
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
      <div className="h-[100dvh] w-full max-w-full relative pb-32 overflow-x-hidden overflow-y-auto">
        <div className="w-full max-w-full overflow-x-hidden">
            {children}
        </div>
      </div>
    </AppLayout>
  );
}
