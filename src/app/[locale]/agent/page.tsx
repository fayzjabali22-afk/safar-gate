'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { ProxyBookingForm } from '@/components/agent/proxy-booking-form';
import { SmartRadar } from '@/components/agent/smart-radar';
import { RecentOpsList } from '@/components/agent/recent-ops-list';
import { AgentAchievementPulse } from '@/components/agent/agent-achievement-pulse';
import { AgentHistoryArchive } from '@/components/agent/agent-history-archive';
import { Cloud, Loader2, Settings, Zap, History } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useActiveMarkets } from '@/hooks/use-active-markets';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from '@/i18n/routing';
import { useSovereignSearch } from '@/hooks/use-sovereign-search';
import { useAgentArchive } from '@/hooks/use-agent-archive';

/**
 * @page AgentDashboard
 * @description THE REINFORCED SOVEREIGN CLOUD (STERILIZED - V32.0 - SCR-865-FINAL)
 * [PROTOCOL 16]: Diamond Sterilized. Eradicated useDelegatePulse redundant artery.
 * [PROTOCOL 88]: Zero-Waste logic. Achievement metrics derived from Archive SSOT.
 * [SCR-865-FINAL]: Achievement Reactor Welding complete.
 */
export default function AgentDashboard() {
  const { profile, isLoading: isProfileLoading, isMaster } = useUserProfile();
  const { activeMarkets, isLoading: isLoadingMarkets } = useActiveMarkets();
  
  // [PROTOCOL 88]: Unified Artery Pulse - The SINGLE source of truth for both History and Achievements
  const { recent, archive, isLoading: isArchiveLoading, counts } = useAgentArchive();

  // [PROTOCOL 43]: Neural Search Artery
  const { 
    filters, recentRoutes, updateFilters, 
    matchedTrips, matchedCarriers, radarStatus 
  } = useSovereignSearch();

  const isGlobalLoading = isProfileLoading || isLoadingMarkets;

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

  // [PROTOCOL 16 & SSOT]: Deriving metrics purely from the unified archive artery (counts.success)
  // [SCR-865-FINAL]: Eradicated useDelegatePulse to save 100% of achievement-specific reads.
  const achievementMetrics = {
    target: profile?.agentTarget || 50,
    current: counts.success || 0, // Real-time derivation from the Artery
    bonus: profile?.agentBonus || 0,
    currency: profile?.currency || 'JOD'
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-700 p-4 pb-32" dir="rtl">
      
      <header className="flex justify-between items-center px-2">
          <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-xl border border-primary/20"><Cloud className="h-6 w-6 text-primary" /></div>
              <div><h1 className="font-black text-xl tracking-tighter text-foreground">سحاب الوكيل</h1><p className="text-[10px] font-mono text-primary/60 uppercase tracking-widest">Arterial Pulse v32.0 [FINAL]</p></div>
          </div>
          <Link href="/agent/cockpit">
              <Badge variant="outline" className="bg-primary text-black border-primary font-black text-[10px] gap-1 px-3 py-1.5 shadow-lg rounded-xl cursor-pointer hover:bg-primary/90 transition-all active:scale-95 group">
                  ملفي وإدارتي <Settings className="h-3 w-3 group-hover:rotate-90 transition-transform" />
              </Badge>
          </Link>
      </header>

      {/* [SSOT]: Feeding the UI Island with derived truth from the archive artery */}
      <LocalErrorBoundary fallbackTitle="تعثر مفاعل الإنجازات">
        <AgentAchievementPulse 
          metrics={achievementMetrics} 
          isMaster={isMaster} 
          firstName={profile?.firstName} 
        />
      </LocalErrorBoundary>

      <Tabs defaultValue="operations" className="w-full">
        <TabsList className="grid w-full grid-cols-2 h-14 bg-card/50 border rounded-[1.5rem] p-1 mb-6 shadow-sm">
          <TabsTrigger value="operations" className="font-black text-xs gap-2 data-[state=active]:bg-primary data-[state=active]:text-black rounded-2xl transition-all">
            <Zap className="h-4 w-4" /> رادار العمليات
          </TabsTrigger>
          <TabsTrigger value="financials" className="font-black text-xs gap-2 data-[state=active]:bg-primary data-[state=active]:text-black rounded-2xl transition-all">
            <History className="h-4 w-4" /> السجل التاريخي
          </TabsTrigger>
        </TabsList>

        <TabsContent value="operations" className="space-y-6 animate-in slide-in-from-right-4 duration-500 m-0">
          <LocalErrorBoundary fallbackTitle="تعثر رادار الاستكشاف">
            <SmartRadar 
              activeMarkets={activeMarkets} 
              locale={profile?.operatingCountry || 'ar'} 
              filters={filters}
              recentRoutes={recentRoutes}
              updateFilters={updateFilters}
              matchedTrips={matchedTrips}
              matchedCarriers={matchedCarriers}
              radarStatus={radarStatus}
            />
          </LocalErrorBoundary>

          <div className="space-y-3">
              <RecentOpsList trips={recent} isLoading={isArchiveLoading} isMaster={isMaster} />
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em] px-2 flex items-center justify-start gap-2">
                <Zap className="h-3 w-3 text-primary" /> غرفة الحجز بالإنابة
            </h3>
            <ProxyBookingForm prefilledData={filters} />
          </div>
        </TabsContent>

        <TabsContent value="financials" className="animate-in slide-in-from-left-4 duration-500 m-0">
          <LocalErrorBoundary fallbackTitle="تعثر الأرشيف التاريخي">
            <AgentHistoryArchive trips={archive} />
          </LocalErrorBoundary>
        </TabsContent>
      </Tabs>
    </div>
  );
}
