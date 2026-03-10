
'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { ProxyBookingForm } from '@/components/agent/proxy-booking-form';
import { Activity, ShieldCheck, ShieldAlert, ArrowRight, Cloud, Loader2, Zap, Clock, MapPin, Search, Bus } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useDoc, useFirestore, useMemoFirebase, useCollection } from '@/firebase';
import { doc, collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Staff } from '@/types/staff';
import type { Trip } from '@/lib/data';
import { formatDate } from '@/lib/formatters';
import { useLocale } from 'next-intl';
import { getCityName } from '@/lib/constants';

/**
 * @page AgentDashboard
 * @description THE REINFORCED SOVEREIGN CLOUD (STERILIZED - SCR-824 V1.0)
 * [SCR-824]: Injected Global Discovery Radar for Agents to search all Scheduled Trips.
 * Protocols: 16 (Hygiene), 88 (Zero Waste), 30 (Backend-First Guard).
 */
export default function AgentDashboard() {
  const { profile, isLoading, securityLevel, user } = useUserProfile();
  const firestore = useFirestore();
  const router = useRouter();
  const locale = useLocale();
  
  const isMaster = securityLevel === 'MASTER';

  // Search State for Global Radar
  const [searchOrigin, setSearchOrigin] = useState('');
  const [searchDest, setSearchDest] = useState('');

  // 1. [PROTOCOL 88]: Sovereign Artery - Fetching metrics from Staff Registry (SSOT)
  const staffRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'staff_registry', user.uid);
  }, [firestore, user?.uid]);

  const { data: staffData, isLoading: isStaffLoading } = useDoc<Staff>(staffRef);

  // 2. [SCR-822]: Recent Operations Radar
  const recentProxiesQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid || isMaster) return null; 
    return query(
      collection(firestore, 'trips'),
      where('agentId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );
  }, [firestore, user?.uid, isMaster]);

  const { data: realProxies } = useCollection<Trip>(recentProxiesQuery);

  // 3. [SCR-824]: Global Scheduled Trips Discovery Radar
  const globalDiscoveryQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    let constraints: any[] = [
      where('status', '==', 'Planned'),
      orderBy('departureDate', 'asc'),
      limit(10)
    ];
    // Filtering logic is done client-side for immediate feedback unless a heavy query is needed
    return query(collection(firestore, 'trips'), ...constraints);
  }, [firestore]);

  const { data: allPlannedTrips, isLoading: isLoadingDiscovery } = useCollection<Trip>(globalDiscoveryQuery);

  const filteredDiscovery = useMemo(() => {
    if (!allPlannedTrips) return [];
    return allPlannedTrips.filter(trip => {
      const matchOrigin = !searchOrigin || trip.origin.toLowerCase().includes(searchOrigin.toLowerCase());
      const matchDest = !searchDest || trip.destination.toLowerCase().includes(searchDest.toLowerCase());
      return matchOrigin && matchDest;
    });
  }, [allPlannedTrips, searchOrigin, searchDest]);

  const metrics = useMemo(() => {
    const data = staffData || (profile as any);
    const target = data?.agentTarget || 50;
    const current = data?.currentBalance || 0;
    const bonus = data?.agentBonus || 0;
    
    return {
      target,
      current,
      progress: Math.min((current / target) * 100, 100),
      bonus,
      currency: data?.currency || profile?.currency || 'JOD'
    };
  }, [staffData, profile]);

  if (isLoading || isStaffLoading) {
     return (
        <div className="flex justify-center items-center h-screen"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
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
                <p className="text-[10px] font-mono text-primary/60 uppercase tracking-widest">Discovery Radar Active</p>
              </div>
          </div>
          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-black text-[9px] gap-1 px-3 py-1 shadow-sm rounded-full">
              <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              نبض متصل
          </Badge>
      </header>

      {/* Target Radar */}
      <Card className="border-primary/10 shadow-2xl overflow-hidden rounded-[2.5rem] bg-card relative">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
        <CardHeader className="pb-2">
            <div className="flex justify-between items-start">
                <div className="space-y-1 text-right">
                    <CardTitle className="text-2xl font-black tracking-tight text-foreground">
                        مرحباً، {profile?.firstName}
                    </CardTitle>
                    <div className="flex items-center justify-end gap-2 text-muted-foreground text-[10px] font-bold uppercase tracking-widest">
                        هوية سيادية موثقة
                        <ShieldCheck className="h-3 w-3 text-primary" />
                    </div>
                </div>
                <div className="p-3 bg-primary/10 rounded-2xl text-primary">
                    <Activity className="h-6 w-6" />
                </div>
            </div>
        </CardHeader>
        <CardContent className="space-y-8 pt-4">
            <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-muted/30 rounded-3xl border border-dashed space-y-1 text-right">
                    <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">المكافأة المستهدفة</span>
                    <p className="text-2xl font-black text-primary font-mono">
                        {metrics.bonus} <span className="text-xs text-primary/70">{metrics.currency}</span>
                    </p>
                </div>
                <div className="p-4 bg-muted/30 rounded-3xl border border-dashed space-y-1 text-left" dir="ltr">
                    <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest block text-right">التقدم الميداني</span>
                    <p className="text-2xl font-black font-mono text-right text-foreground">
                        {metrics.current} <span className="text-xs text-primary">/ {metrics.target}</span>
                    </p>
                </div>
            </div>
            <div className="space-y-3 text-right">
                <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                    <span>مؤشر الإنجاز السيادي</span>
                    <span className="text-primary">{metrics.progress.toFixed(0)}%</span>
                </div>
                <Progress value={metrics.progress} className="h-4 bg-muted rounded-full" />
            </div>
        </CardContent>
      </Card>

      {/* [SCR-824]: Global Discovery Radar (Searching Scheduled Trips) */}
      <div className="space-y-4">
        <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em] px-2 flex items-center justify-start gap-2">
            <Search className="h-3 w-3 text-primary" />
            استكشاف الرحلات المجدولة (Live Radar)
        </h3>
        <Card className="border-primary/10 bg-card/50 backdrop-blur-md rounded-3xl overflow-hidden shadow-sm">
            <CardHeader className="p-4 bg-muted/20 border-b">
                <div className="grid grid-cols-2 gap-2">
                    <Input 
                        placeholder="من مدينة..." 
                        value={searchOrigin} 
                        onChange={e => setSearchOrigin(e.target.value)} 
                        className="h-10 text-xs text-right bg-background border-primary/10"
                    />
                    <Input 
                        placeholder="إلى مدينة..." 
                        value={searchDest} 
                        onChange={e => setSearchDest(e.target.value)} 
                        className="h-10 text-xs text-right bg-background border-primary/10"
                    />
                </div>
            </CardHeader>
            <CardContent className="p-0">
                {isLoadingDiscovery ? (
                    <div className="p-10 text-center"><Loader2 className="h-6 w-6 animate-spin text-primary/30 mx-auto" /></div>
                ) : filteredDiscovery.length === 0 ? (
                    <div className="p-10 text-center text-xs text-muted-foreground italic">لا توجد رحلات مجدولة تطابق هذا المسار حالياً.</div>
                ) : (
                    <div className="divide-y border-border/50">
                        {filteredDiscovery.map(trip => (
                            <div key={trip.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                                <div className="flex flex-col gap-1 text-right">
                                    <div className="flex items-center gap-2">
                                        <Bus className="h-3 w-3 text-primary" />
                                        <span className="text-sm font-black">{trip.carrierName || 'ناقل معتمد'}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-bold">
                                        <MapPin className="h-3 w-3 text-primary/60" />
                                        {getCityName(trip.origin, locale)} ◄ {getCityName(trip.destination, locale)}
                                    </div>
                                </div>
                                <div className="flex flex-col items-end gap-1">
                                    <Badge variant="outline" className="text-[10px] font-mono bg-primary/5 text-primary border-primary/10">
                                        {trip.price} {trip.currency}
                                    </Badge>
                                    <span className="text-[8px] font-mono opacity-50">
                                        {formatDate(trip.departureDate, 'HH:mm', locale)}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em] px-2 flex items-center justify-start gap-2">
            <Zap className="h-3 w-3 text-primary" />
            غرفة الحجز بالإنابة (تأسيس رحلة)
        </h3>
        <ProxyBookingForm />
      </div>

    </div>
  );
}
