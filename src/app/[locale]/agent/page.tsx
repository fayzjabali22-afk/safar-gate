
'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useUserProfile } from '@/hooks/use-user-profile';
import { ProxyBookingForm } from '@/components/agent/proxy-booking-form';
import { SmartRadar } from '@/components/agent/smart-radar';
import { RecentOpsList } from '@/components/agent/recent-ops-list';
import { AgentAchievementPulse } from '@/components/agent/agent-achievement-pulse';
import { 
  Activity, Cloud, Loader2, Zap
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { Staff } from '@/types/staff';
import { useActiveMarkets } from '@/hooks/use-active-markets';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { parseISO, isValid } from 'date-fns';

/**
 * @page AgentDashboard
 * @description THE REINFORCED SOVEREIGN CLOUD (STERILIZED - V16.0 - NO ECHO)
 * [V16.0]: Eradicated "Double Echo Syndrome" (SCR-836). Enforced Registry-First Financial SSOT.
 * Protocol 16: Structural Hygiene. Protocol 55: Context Integrity.
 */
export default function AgentDashboard() {
  const { profile, isLoading, user, securityLevel } = useUserProfile();
  const firestore = useFirestore();
  const { activeMarkets, isLoading: isLoadingMarkets } = useActiveMarkets();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // --- 🧠 ARTERIAL HUB STATE (URL PERSISTENCE ENFORCED) ---
  const searchParamsState = useMemo(() => ({
    originCountry: searchParams.get('oc') || '',
    originCity: searchParams.get('o') || '',
    destCountry: searchParams.get('dc') || '',
    destCity: searchParams.get('d') || '',
    travelDate: (() => {
      const dt = searchParams.get('dt');
      if (!dt) return undefined;
      const parsed = parseISO(dt);
      return isValid(parsed) ? parsed : undefined;
    })(),
    seats: parseInt(searchParams.get('s') || '1'),
    vehicleCategory: (searchParams.get('v') as 'any' | 'small' | 'bus') || 'any'
  }), [searchParams]);

  const updateArterialParams = useCallback((updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, val]) => {
      if (val === null || val === '') params.delete(key);
      else params.set(key, val);
    });
    router.replace(`${pathname}?${params.toString()}`);
  }, [router, pathname, searchParams]);

  const isMaster = securityLevel === 'MASTER';
  
  // [SSOT]: Targeting the Professional Registry (Primary Soul)
  const staffRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid || isMaster) return null;
    return doc(firestore, 'staff_registry', user.uid);
  }, [firestore, user?.uid, isMaster]);

  const { data: staffData, isLoading: isStaffLoading } = useDoc<Staff>(staffRef);

  // [SCR-836] DOUBLE ECHO ERADICATION: Strict hierarchy calculation
  // Prevents the UI from flickering between user doc and staff registry doc.
  const achievementMetrics = useMemo(() => {
    if (isMaster) {
      return { target: 50, current: 35, bonus: 250, currency: 'USD' };
    }
    
    // Priority 1: Professional Registry (Staff Record)
    // Priority 2: Civil Profile (Fallback only)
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
                <p className="text-[10px] font-mono text-primary/60 uppercase tracking-widest">Arterial Pulse v7.0 [NO_ECHO]</p>
              </div>
          </div>
          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-black text-[9px] gap-1 px-3 py-1 shadow-sm rounded-full">
              <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" /> نبض متصل
          </Badge>
      </header>

      <LocalErrorBoundary fallbackTitle="تعثر مفاعل الإنجازات">
        <AgentAchievementPulse metrics={achievementMetrics} isMaster={isMaster} firstName={profile?.firstName} />
      </LocalErrorBoundary>

      <LocalErrorBoundary fallbackTitle="تعثر رادار الاستكشاف">
        <SmartRadar 
            searchParams={searchParamsState} 
            setSearchParams={updateArterialParams} 
            activeMarkets={activeMarkets} 
            locale={profile?.operatingCountry || 'ar'} 
        />
      </LocalErrorBoundary>

      <div className="space-y-3">
          <h3 className="text-[11px] font-black text-muted-foreground uppercase tracking-widest px-2 flex items-center justify-start gap-2">
              <Activity className="h-3.5 w-3.5 text-primary" />
              آخر العمليات الميدانية
          </h3>
          <RecentOpsList userId={user?.uid} isMaster={isMaster} />
      </div>

      <div className="space-y-4">
        <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em] px-2 flex items-center justify-start gap-2">
            <Zap className="h-3 w-3 text-primary" />
            غرفة الحجز بالإنابة (تأسيس رحلة)
        </h3>
        <ProxyBookingForm prefilledData={searchParamsState} />
      </div>

    </div>
  );
}
