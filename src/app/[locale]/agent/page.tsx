'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { ProxyBookingForm } from '@/components/agent/proxy-booking-form';
import { SmartRadar } from '@/components/agent/smart-radar';
import { 
  Activity, Cloud, Loader2, Target, TrendingUp, Terminal, Zap
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useState, useMemo } from 'react';
import { useDoc, useFirestore, useMemoFirebase, useCollection } from '@/firebase';
import { doc, collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Staff } from '@/types/staff';
import type { Trip } from '@/lib/data';
import { useLocale } from 'next-intl';
import { getCityName } from '@/lib/constants';
import { useActiveMarkets } from '@/hooks/use-active-markets';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { cn } from '@/lib/utils';

/**
 * @page AgentDashboard
 * @description THE REINFORCED SOVEREIGN CLOUD (STERILIZED - V10.0 - NEURAL HUB)
 * [PROTOCOL 43]: Loose Coupling. Page acts as a state container (Neural Hub).
 * [SCR-829]: Lifted state to enable automatic synchronization between Radar and Reactor.
 */
export default function AgentDashboard() {
  const { profile, isLoading, user, securityLevel } = useUserProfile();
  const firestore = useFirestore();
  const locale = useLocale();
  const { activeMarkets, isLoading: isLoadingMarkets } = useActiveMarkets();
  
  // --- 🧠 UNIFIED NEURAL HUB (LIFTED STATE) ---
  const [searchParams, setSearchParams] = useState({
    originCountry: '',
    originCity: '',
    destCountry: '',
    destCity: '',
    travelDate: undefined as Date | undefined,
    seats: 1,
    vehicleCategory: 'any' as 'any' | 'small' | 'bus'
  });

  const isMaster = securityLevel === 'MASTER';
  
  const staffRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid || isMaster) return null;
    return doc(firestore, 'staff_registry', user.uid);
  }, [firestore, user?.uid, isMaster]);

  const { data: staffData, isLoading: isStaffLoading } = useDoc<Staff>(staffRef);

  const recentProxiesQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid || isMaster) return null;
    return query(
      collection(firestore, 'trips'),
      where('agentId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );
  }, [firestore, user?.uid, isMaster]);

  const { data: recentProxies } = useCollection<Trip>(recentProxiesQuery);

  const metrics = useMemo(() => {
    if (isMaster) return { target: 50, current: 35, progress: 70, bonus: 250, currency: 'USD' };
    const data = staffData || (profile as any);
    const target = data?.agentTarget || 50;
    const current = data?.currentBalance || 0;
    const bonus = data?.agentBonus || 0;
    return {
      target, current, progress: Math.min((current / target) * 100, 100), bonus,
      currency: data?.currency || profile?.currency || 'JOD'
    };
  }, [staffData, profile, isMaster]);

  if (isLoading || (isStaffLoading && !isMaster) || isLoadingMarkets) {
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
                <p className="text-[10px] font-mono text-primary/60 uppercase tracking-widest">Neural Synapse v4.0 [SC-829]</p>
              </div>
          </div>
          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-black text-[9px] gap-1 px-3 py-1 shadow-sm rounded-full">
              <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" /> نبض متصل
          </Badge>
      </header>

      {/* --- 📊 METRICS PULSE --- */}
      <Card className="border-primary/10 shadow-2xl overflow-hidden rounded-[2.5rem] bg-card relative">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
        <CardContent className="space-y-6 pt-6">
            <div className="flex justify-between items-center">
                <div className="text-right">
                    <h2 className="text-2xl font-black tracking-tight text-foreground">{isMaster ? 'القائد فايز' : `كابتن ${profile?.firstName}`}</h2>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">إنجازات الوكيل السيادي</p>
                </div>
                <div className="p-3 bg-primary/10 rounded-2xl text-primary shadow-inner">
                    {isMaster ? <Terminal className="h-6 w-6" /> : <TrendingUp className="h-6 w-6" />}
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-muted/30 rounded-3xl border border-dashed text-right shadow-inner">
                    <span className="text-[9px] text-muted-foreground font-black uppercase">المكافأة المستهدفة</span>
                    <p className="text-xl font-black text-primary font-mono">{metrics.bonus} <span className="text-xs">{metrics.currency}</span></p>
                </div>
                <div className="p-4 bg-muted/30 rounded-3xl border border-dashed text-right shadow-inner">
                    <span className="text-[9px] text-muted-foreground font-black uppercase">التقدم الميداني</span>
                    <p className="text-xl font-black text-foreground font-mono">{metrics.current} / {metrics.target}</p>
                </div>
            </div>
            <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-black uppercase text-muted-foreground">
                    <span>مؤشر الإنجاز</span>
                    <span className="text-primary">{metrics.progress.toFixed(0)}%</span>
                </div>
                <Progress value={metrics.progress} className="h-2 bg-muted rounded-full" />
            </div>
        </CardContent>
      </Card>

      {/* [SCR-829] 🎯 استدعاء الرادار المستخلص وحقن الوصلة العصبية */}
      <SmartRadar 
        searchParams={searchParams} 
        setSearchParams={setSearchParams} 
        activeMarkets={activeMarkets} 
        locale={locale} 
      />

      {/* --- 🚀 RECENT OPERATIONS RADAR --- */}
      <LocalErrorBoundary fallbackTitle="تعثر رادار العمليات">
        <div className="space-y-3">
            <h3 className="text-[11px] font-black text-muted-foreground uppercase tracking-widest px-2 flex items-center justify-start gap-2">
                <Activity className="h-3.5 w-3.5 text-primary" />
                آخر العمليات الميدانية
            </h3>
            <div className="space-y-2">
            {isMaster ? (
                [
                    { id: 'm1', passengerName: 'أحمد علي', origin: 'amman', destination: 'riyadh', status: 'Confirmed' },
                    { id: 'm2', passengerName: 'سارة محمد', origin: 'zarqa', destination: 'jeddah', status: 'Pending-Carrier-Confirmation' }
                ].map((trip) => (
                    <div key={trip.id} className="bg-card border border-border/50 p-4 rounded-[1.5rem] flex justify-between items-center opacity-80 border-dashed">
                        <div className="flex items-center gap-3">
                            <div className={cn("h-2 w-2 rounded-full", trip.status === 'Confirmed' ? "bg-emerald-500" : "bg-amber-500")} />
                            <div>
                                <p className="text-xs font-black">{trip.passengerName} (Mock)</p>
                                <p className="text-[10px] text-muted-foreground font-mono">{getCityName(trip.origin, locale)} ← {getCityName(trip.destination, locale)}</p>
                            </div>
                        </div>
                        <Badge variant="outline" className="text-[8px] font-black uppercase rounded-full">Preview Mode</Badge>
                    </div>
                ))
            ) : (
                recentProxies?.map((trip: Trip) => (
                    <div key={trip.id} className="bg-card border border-border/50 p-4 rounded-[1.5rem] flex justify-between items-center animate-in slide-in-from-right-2 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className={cn("h-2 w-2 rounded-full", trip.status === 'Pending-Carrier-Confirmation' ? "bg-amber-500 animate-pulse" : "bg-emerald-500")} />
                        <div>
                        <p className="text-xs font-black">{trip.passengerName || 'عميل سيادي'}</p>
                        <p className="text-[10px] text-muted-foreground font-mono">{getCityName(trip.origin, locale)} ← {getCityName(trip.destination, locale)}</p>
                        </div>
                    </div>
                    <Badge variant="secondary" className="text-[9px] font-black bg-muted/50 rounded-full px-3">
                        {trip.status === 'Pending-Carrier-Confirmation' ? 'بانتظار الناقل ⏳' : 'منشور للسوق 🌍'}
                    </Badge>
                    </div>
                ))
            )}
            {(!isMaster && (!recentProxies || recentProxies.length === 0)) && (
                <p className="text-center text-[10px] text-muted-foreground py-4 italic">لا يوجد عمليات رصد نشطة حالياً</p>
            )}
            </div>
        </div>
      </LocalErrorBoundary>

      {/* --- ⚡ PROXY BOOKING REACTOR --- */}
      <div className="space-y-4">
        <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em] px-2 flex items-center justify-start gap-2">
            <Zap className="h-3 w-3 text-primary" />
            غرفة الحجز بالإنابة (تأسيس رحلة)
        </h3>
        {/* [SCR-829] تمرير النية الجغرافية للمفاعل آلياً */}
        <ProxyBookingForm prefilledData={searchParams} />
      </div>

    </div>
  );
}
