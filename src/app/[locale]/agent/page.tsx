'use client';

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useUserProfile } from '@/hooks/use-user-profile';
import { ProxyBookingForm } from '@/components/agent/proxy-booking-form';
import { SmartRadar } from '@/components/agent/smart-radar';
import { RecentOpsList } from '@/components/agent/recent-ops-list';
import { AgentAchievementPulse } from '@/components/agent/agent-achievement-pulse';
import { AgentCommissionLedger } from '@/components/agent/agent-commission-ledger';
import { AgentLedger } from '@/components/agent/agent-ledger';
import { 
  Activity, Cloud, Loader2, Zap, Coins, History
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { Staff } from '@/types/staff';
import { useActiveMarkets } from '@/hooks/use-active-markets';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { useDelegatePulse } from '@/hooks/use-delegate-pulse';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * @page AgentDashboard
 * @description THE REINFORCED SOVEREIGN CLOUD (STERILIZED - V24.0 - PROTOCOL 16)
 * [V24.0]: Diamond Sterilization. Enforced Protocol 88 and Single Source of Truth.
 * Protocol 16: Zero Spaghetti. Protocol 88: Performance Optimized.
 */
export default function AgentDashboard() {
  const { profile, isLoading, user, isMaster } = useUserProfile();
  const firestore = useFirestore();
  const { activeMarkets, isLoading: isLoadingMarkets } = useActiveMarkets();
  const isInitialized = useRef(false);

  const [sovereignCarriers, setSovereignCarriers] = useState<any[]>([]);
  const { delegateProfile, commissions, isLoading: isFinancialLoading } = useDelegatePulse();

  // [PROTOCOL 16]: Centralized Search State with stable structure
  const [searchState, setSearchState] = useState({
    originCountry: '',
    originCity: '',
    destCountry: '',
    destCity: '',
    travelDate: undefined as Date | undefined,
    seats: 1,
    vehicleCategory: 'any' as 'any' | 'small' | 'bus'
  });

  // [PROTOCOL 55]: Arterial Context Persistence - Load from Local Memory
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem('safar_agent_radar_memory');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.travelDate) parsed.travelDate = new Date(parsed.travelDate);
        setSearchState(prev => ({ ...prev, ...parsed }));
      }
    } catch (e) {
      console.warn("[Sovereign Memory] Radar restore failed.");
    }
    isInitialized.current = true;
  }, []);

  // [PROTOCOL 55]: Arterial Context Persistence - Sync to Local Memory
  useEffect(() => {
    if (typeof window === 'undefined' || !isInitialized.current) return;
    try {
      localStorage.setItem('safar_agent_radar_memory', JSON.stringify(searchState));
    } catch (e) {
      console.warn("[Sovereign Memory] Radar sync failed.");
    }
  }, [searchState]);

  // [PROTOCOL 88]: Stable handler to prevent re-renders
  const updateSearch = useCallback((updates: any) => {
    setSearchState(prev => {
      if (typeof updates === 'function') {
        return updates(prev);
      }
      return { ...prev, ...updates };
    });
  }, []);

  const staffRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid || isMaster) return null;
    return doc(firestore, 'staff_registry', user.uid);
  }, [firestore, user?.uid, isMaster]);

  const { data: staffData, isLoading: isStaffLoading } = useDoc<Staff>(staffRef);

  // [PROTOCOL 16/88]: Memoized Metrics Reactor
  const achievementMetrics = useMemo(() => {
    if (isMaster) {
      return { target: 50, current: 35, bonus: 250, currency: 'USD' };
    }
    const source = staffData || (profile as any);
    return {
      target: source?.agentTarget || 50,
      current: source?.currentBalance || 0,
      bonus: source?.agentBonus || 0,
      currency: source?.currency || profile?.currency || 'JOD'
    };
  }, [staffData, profile, isMaster]);

  const isGlobalLoading = isLoading || (isStaffLoading && !isMaster) || isLoadingMarkets;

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
              <div className="p-2 bg-primary/10 rounded-xl border border-primary/20">
                <Cloud className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="font-black text-xl tracking-tighter text-foreground">سحاب الوكيل</h1>
                <p className="text-[10px] font-mono text-primary/60 uppercase tracking-widest">Arterial Pulse v24.0 [STERILIZED]</p>
              </div>
          </div>
          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-black text-[9px] gap-1 px-3 py-1 shadow-sm rounded-full">
              <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" /> نبض متصل
          </Badge>
      </header>

      <LocalErrorBoundary fallbackTitle="تعثر مفاعل الإنجازات">
        <AgentAchievementPulse metrics={achievementMetrics} isMaster={isMaster} firstName={profile?.firstName} />
      </LocalErrorBoundary>

      <Tabs defaultValue="operations" className="w-full">
        <TabsList className="grid w-full grid-cols-2 h-14 bg-card/50 border rounded-[1.5rem] p-1 mb-6 shadow-sm">
          <TabsTrigger value="operations" className="font-black text-xs gap-2 data-[state=active]:bg-primary data-[state=active]:text-black rounded-2xl transition-all">
            <Activity className="h-4 w-4" /> رادار العمليات
          </TabsTrigger>
          <TabsTrigger value="financials" className="font-black text-xs gap-2 data-[state=active]:bg-primary data-[state=active]:text-black rounded-2xl transition-all">
            <Coins className="h-4 w-4" /> السجل المالي
          </TabsTrigger>
        </TabsList>

        <TabsContent value="operations" className="space-y-6 animate-in slide-in-from-right-4 duration-500 m-0">
          <LocalErrorBoundary fallbackTitle="تعثر رادار الاستكشاف">
            <SmartRadar 
                searchParams={searchState} 
                setSearchParams={updateSearch} 
                activeMarkets={activeMarkets} 
                locale={profile?.operatingCountry || 'ar'} 
                onCarriersDiscovered={setSovereignCarriers}
            />
          </LocalErrorBoundary>

          <div className="space-y-3">
              <h3 className="text-[11px] font-black text-muted-foreground uppercase tracking-widest px-2 flex items-center justify-start gap-2">
                  <History className="h-3.5 w-3.5 text-primary" />
                  آخر العمليات الميدانية
              </h3>
              <RecentOpsList userId={user?.uid} isMaster={isMaster} />
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em] px-2 flex items-center justify-start gap-2">
                <Zap className="h-3 w-3 text-primary" />
                غرفة الحجز بالإنابة (تأسيس رحلة)
            </h3>
            <ProxyBookingForm 
                prefilledData={{
                    originCountry: searchState.originCountry,
                    originCity: searchState.originCity,
                    destCountry: searchState.destCountry,
                    destCity: searchState.destCity,
                    travelDate: searchState.travelDate,
                    seats: searchState.seats,
                    vehicleCategory: searchState.vehicleCategory
                }} 
                availableCarriers={sovereignCarriers}
            />
          </div>

          <div className="pt-2">
            <AgentLedger isMaster={isMaster} />
          </div>
        </TabsContent>

        <TabsContent value="financials" className="animate-in slide-in-from-left-4 duration-500 m-0">
          <LocalErrorBoundary fallbackTitle="تعثر السجل المالي">
            <AgentCommissionLedger commissions={commissions} isLoading={isFinancialLoading} />
          </LocalErrorBoundary>
        </TabsContent>
      </Tabs>

    </div>
  );
}
