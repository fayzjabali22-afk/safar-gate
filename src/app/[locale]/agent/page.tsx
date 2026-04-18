'use client';

/**
 * @page AgentDashboard
 * @description THE REINFORCED SOVEREIGN AGENT CLOUD (STERILIZED - V43.0 - SCR-088)
 * [PROTOCOL 16]: Diamond Sterilization. Clean separate responsibilities.
 * [PROTOCOL 55]: URL Persistence for tabs and filters.
 * [SCR-088]: Full Arabic Localization for all control nodes.
 */

import { useUserProfile } from '@/hooks/use-user-profile';
import { ProxyBookingForm } from '@/components/agent/proxy-booking-form';
import { SmartRadar } from '@/components/agent/smart-radar';
import { RecentOpsList } from '@/components/agent/recent-ops-list';
import { AgentAchievementPulse } from '@/components/agent/agent-achievement-pulse';
import { AgentHistoryArchive } from '@/components/agent/agent-history-archive';
import { Cloud, Loader2, Settings, Zap, History, LayoutGrid, Terminal } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useActiveMarkets } from '@/hooks/use-active-markets';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from '@/i18n/routing';
import { useAgentArchive } from '@/hooks/use-agent-archive';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { triggerHaptic } from '@/lib/utils';

export default function AgentDashboard() {
  const { profile, isLoading: isProfileLoading, isMaster } = useUserProfile();
  const { activeMarkets, isLoading: isLoadingMarkets } = useActiveMarkets();
  const { recent, archive, isLoading: isArchiveLoading, counts } = useAgentArchive();
  
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // [PROTOCOL 55]: URL Artery - Tab state remains fixed during transit
  const activeTab = searchParams.get('tab') || 'operations';

  const handleTabChange = useCallback((val: string) => {
    triggerHaptic('light');
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', val);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [router, pathname, searchParams]);

  const isGlobalLoading = isProfileLoading || isLoadingMarkets;

  if (isGlobalLoading) {
     return (
        <div className="flex justify-center items-center h-screen bg-slate-950">
            <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="text-primary font-mono text-[10px] uppercase tracking-widest animate-pulse">Initializing Agent Cloud...</p>
            </div>
        </div>
     );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-1000 p-4 pb-32" dir="rtl">
      
      {/* Sovereign Header */}
      <header className="flex justify-between items-center px-2">
          <div className="flex items-center gap-3">
              <div className="p-2.5 bg-primary/10 rounded-2xl border border-primary/20 shadow-inner"><Cloud className="h-7 w-7 text-primary" /></div>
              <div>
                <h1 className="font-black text-2xl tracking-tighter text-white italic uppercase italic">سحاب الوكيل</h1>
                <div className="flex items-center gap-1.5 mt-0.5">
                    <Terminal className="h-3 w-3 text-primary opacity-50" />
                    <p className="text-[9px] font-black text-primary/60 uppercase tracking-[0.3em]">Arterial Node v43.0 [STERILIZED]</p>
                </div>
              </div>
          </div>
          <Link href="/agent/cockpit">
              <Badge variant="outline" className="bg-primary text-black border-primary font-black text-[10px] gap-2 px-4 py-2 shadow-2xl rounded-2xl cursor-pointer hover:bg-primary/90 transition-all active:scale-95 group">
                  <Settings className="h-3.5 w-3.5 group-hover:rotate-90 transition-transform duration-500" />
                  إدارة الحساب
              </Badge>
          </Link>
      </header>

      {/* Target Achievement Artery */}
      <LocalErrorBoundary fallbackTitle="تعثر مفاعل الإنجازات">
        <AgentAchievementPulse 
          completedTrips={counts.success}
          target={profile?.agentTarget || 50}
          bonus={profile?.agentBonus || 0}
          currency={profile?.currency || 'JOD'}
          isMaster={isMaster} 
          firstName={profile?.firstName} 
        />
      </LocalErrorBoundary>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2 h-16 bg-card/60 border-2 border-white/5 rounded-[2rem] p-1.5 mb-8 shadow-2xl backdrop-blur-xl">
          <TabsTrigger value="operations" className="font-black text-xs gap-2 data-[state=active]:bg-primary data-[state=active]:text-black rounded-[1.5rem] transition-all uppercase tracking-tighter">
            <Zap className="h-4 w-4" /> رادار العمليات
          </TabsTrigger>
          <TabsTrigger value="financials" className="font-black text-xs gap-2 data-[state=active]:bg-primary data-[state=active]:text-black rounded-[1.5rem] transition-all uppercase tracking-tighter">
            <History className="h-4 w-4" /> السجل التاريخي
          </TabsTrigger>
        </TabsList>

        <TabsContent value="operations" className="space-y-8 animate-in slide-in-from-right-10 duration-700 m-0">
          <LocalErrorBoundary fallbackTitle="تعثر رادار الاستكشاف">
            <SmartRadar activeMarkets={activeMarkets} />
          </LocalErrorBoundary>

          <section className="space-y-4">
              <h3 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.4em] px-3 flex items-center justify-start gap-3 animate-pulse">
                  <LayoutGrid className="h-3.5 w-3.5 text-primary" /> العمليات الجارية (المسح اللحظي)
              </h3>
              <RecentOpsList trips={recent} isLoading={isArchiveLoading} isMaster={isMaster} />
          </section>

          <section className="space-y-4 pt-6 border-t border-white/5">
            <h3 className="text-[10px] font-black text-primary uppercase tracking-[0.4em] px-3 flex items-center justify-start gap-3">
                <Zap className="h-3.5 w-3.5" /> مفاعل الحجز بالإنابة
            </h3>
            <ProxyBookingForm />
          </section>
        </TabsContent>

        <TabsContent value="financials" className="animate-in slide-in-from-left-10 duration-700 m-0">
          <LocalErrorBoundary fallbackTitle="تعثر الأرشيف التاريخي">
            <AgentHistoryArchive trips={archive} />
          </LocalErrorBoundary>
        </TabsContent>
      </Tabs>

      <footer className="py-10 flex flex-col items-center gap-3 opacity-20 hover:opacity-100 transition-opacity">
          <div className="h-px w-32 bg-gradient-to-r from-transparent via-primary to-transparent" />
          <p className="text-[8px] font-black uppercase tracking-[0.6em] text-muted-foreground">Sovereign Immune System Active • Protocol 16</p>
      </footer>
    </div>
  );
}
