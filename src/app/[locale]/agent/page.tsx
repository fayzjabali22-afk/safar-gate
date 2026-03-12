'use client';

import { useEffect, useCallback } from 'react';
import { useUserProfile } from '@/hooks/use-user-profile';
import { ProxyBookingForm } from '@/components/agent/proxy-booking-form';
import { SmartRadar } from '@/components/agent/smart-radar';
import { RecentOpsList } from '@/components/agent/recent-ops-list';
import { AgentAchievementPulse } from '@/components/agent/agent-achievement-pulse';
import { AgentLedger } from '@/components/agent/agent-ledger';
import { Cloud, Loader2, Zap, Settings } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useActiveMarkets } from '@/hooks/use-active-markets';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { useDelegatePulse } from '@/hooks/use-delegate-pulse';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from '@/i18n/routing';
import { useSovereignSearch } from '@/hooks/use-sovereign-search';
import { ERROR_CODES } from '@/lib/error-dictionary';

/**
 * @page AgentDashboard
 * @description THE REINFORCED SOVEREIGN CLOUD (STERILIZED - V29.0 - SCR-860)
 * [V29.0]: Applied Protocol 20 Sterilization for search memory. Unified ERROR_CODES.
 * Protocol 43: Archipelego of Independent Islands. 
 * Dashboard is now a pure layout assembly, zero logic bleed.
 */
export default function AgentDashboard() {
  const { profile, isLoading, user, isMaster } = useUserProfile();
  const { activeMarkets, isLoading: isLoadingMarkets } = useActiveMarkets();
  const { metrics, isLoading: isFinancialLoading } = useDelegatePulse();
  const { filters, updateFilters } = useSovereignSearch();

  // [PROTOCOL 20]: Forensic memory sync shield - [SCR-860]
  const syncMemory = useCallback(() => {
    try {
      const saved = localStorage.getItem('safar_agent_radar_memory');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.travelDate) parsed.travelDate = new Date(parsed.travelDate);
        updateFilters(parsed);
      }
    } catch (e) {
      console.warn(`[Sovereign Memory] ${ERROR_CODES.ERR_RADAR_SYNC_FAIL.en}`);
    }
  }, [updateFilters]);

  useEffect(() => {
    syncMemory();
  }, [syncMemory]);

  const isGlobalLoading = isLoading || isFinancialLoading || isLoadingMarkets;

  if (isGlobalLoading) {
     return (
        <div className="flex justify-center items-center h-screen bg-slate-950">
            <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="text-primary font-mono text-[10px] uppercase tracking-widest animate-pulse">Syncing Sovereign Data...</p>
            </div>
        </div>
     );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-700 p-4 pb-32" dir="rtl">
      
      <header className="flex justify-between items-center px-2">
          <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-xl border border-primary/20"><Cloud className="h-6 w-6 text-primary" /></div>
              <div><h1 className="font-black text-xl tracking-tighter text-foreground">سحاب الوكيل</h1><p className="text-[10px] font-mono text-primary/60 uppercase tracking-widest">Arterial Pulse v29.0 [SCR-860]</p></div>
          </div>
          <Link href="/agent/cockpit">
              <Badge variant="outline" className="bg-primary text-black border-primary font-black text-[10px] gap-1 px-3 py-1.5 shadow-lg rounded-xl cursor-pointer hover:bg-primary/90 transition-all active:scale-95 group">
                  ملفي وإدارتي <Settings className="h-3 w-3 group-hover:rotate-90 transition-transform" />
              </Badge>
          </Link>
      </header>

      <LocalErrorBoundary fallbackTitle="تعثر مفاعل الإنجازات">
        <AgentAchievementPulse metrics={metrics} isMaster={isMaster} firstName={profile?.firstName} />
      </LocalErrorBoundary>

      <Tabs defaultValue="operations" className="w-full">
        <TabsList className="grid w-full grid-cols-2 h-14 bg-card/50 border rounded-[1.5rem] p-1 mb-6 shadow-sm">
          <TabsTrigger value="operations" className="font-black text-xs gap-2 data-[state=active]:bg-primary data-[state=active]:text-black rounded-2xl transition-all">
            <Zap className="h-4 w-4" /> رادار العمليات
          </TabsTrigger>
          <TabsTrigger value="financials" className="font-black text-xs gap-2 data-[state=active]:bg-primary data-[state=active]:text-black rounded-2xl transition-all">
            <Settings className="h-4 w-4" /> السجل التاريخي
          </TabsTrigger>
        </TabsList>

        <TabsContent value="operations" className="space-y-6 animate-in slide-in-from-right-4 duration-500 m-0">
          <LocalErrorBoundary fallbackTitle="تعثر رادار الاستكشاف">
            <SmartRadar activeMarkets={activeMarkets} locale={profile?.operatingCountry || 'ar'} />
          </LocalErrorBoundary>

          <div className="space-y-3">
              <RecentOpsList userId={user?.uid} isMaster={isMaster} />
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em] px-2 flex items-center justify-start gap-2">
                <Zap className="h-3 w-3 text-primary" /> غرفة الحجز بالإنابة
            </h3>
            <ProxyBookingForm prefilledData={filters} />
          </div>

          <div className="pt-4">
            <AgentLedger isMaster={isMaster} />
          </div>
        </TabsContent>

        <TabsContent value="financials" className="animate-in slide-in-from-left-4 duration-500 m-0">
          <div className="p-12 text-center text-xs text-muted-foreground bg-muted/5 rounded-[2.5rem] border-2 border-dashed border-primary/10">
              السجل التاريخي الكامل متاح في قمرة القيادة السيادية.
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
