'use client';

import { ReactNode } from 'react';
import { AppLayout } from '@/components/app-layout';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Cloud, ShieldAlert, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

/**
 * @layout AgentLayout
 * @description THE REINFORCED SOVEREIGN SHELL (STERILIZED - SCR-820 V1.0)
 * [SCR-820 V1.0]: Injected "Pre-emptive Shield" to prevent permission crashes.
 * Enforces strict authorization before mounting AppLayout and its hooks.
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

  // [SCR-820] THE PRE-EMPTIVE SHIELD: Blocking unauthorized access before AppLayout mounts
  // This prevents global hooks inside AppLayout from triggering Firebase permission errors.
  const isAuthorized = profile?.role === 'agent' || securityLevel === 'MASTER' || securityLevel === 'ADMIN';

  if (!isAuthorized) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-8 text-center space-y-6" dir="rtl">
        <div className="p-6 bg-destructive/10 rounded-full border border-destructive/20">
          <ShieldAlert className="h-20 w-20 text-destructive animate-pulse" />
        </div>
        <div className="max-w-md space-y-3">
          <h2 className="text-3xl font-black text-foreground tracking-tighter">منطقة محظورة سيادياً</h2>
          <p className="text-muted-foreground font-bold leading-relaxed">
            عذراً، محاولة الدخول إلى سحاب الوكيل مرفوضة من قبل حرس الحدود. حسابك (<strong>{user?.email}</strong>) لا يمتلك الختم الرقمي اللازم للعبور.
          </p>
        </div>
        <Button variant="outline" className="gap-2 rounded-2xl h-12 px-8 font-black shadow-lg" onClick={() => router.push('/')}>
          <ArrowRight className="h-4 w-4" /> العودة للساحة العامة
        </Button>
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
      {/* [SCR-815 V1.0] The Artificial Lung (Scroll Container) */}
      <div className="h-[100dvh] w-full overflow-y-auto overflow-x-hidden pb-24 scroll-smooth">
        {children}
      </div>
    </AppLayout>
  );
}
