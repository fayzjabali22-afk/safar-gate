'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { ProxyBookingForm } from '@/components/agent/proxy-booking-form';
import { Activity, ShieldCheck, ShieldAlert, ArrowRight, Cloud, Coins, Loader2, Zap, Clock, MapPin, Terminal } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useDoc, useFirestore, useMemoFirebase, useCollection } from '@/firebase';
import { doc, collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Staff } from '@/types/staff';
import type { Trip } from '@/lib/data';
import { formatDate } from '@/lib/formatters';
import { useLocale } from 'next-intl';

/**
 * @page AgentDashboard
 * @description THE REINFORCED SOVEREIGN CLOUD (STERILIZED - SCR-822 V1.0)
 * [SCR-822]: Fixed Master Permission Crash by suppressing collection queries for non-agents.
 * Protocols: 16 (Hygiene), 88 (Zero Waste), 30 (Backend-First Guard).
 */
export default function AgentDashboard() {
  const { profile, isLoading, securityLevel, user } = useUserProfile();
  const firestore = useFirestore();
  const router = useRouter();
  const locale = useLocale();
  
  const isMaster = securityLevel === 'MASTER';

  // [PROTOCOL 88]: Sovereign Artery - Fetching deep financial metrics from Staff Registry
  const staffRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'staff_registry', user.uid);
  }, [firestore, user?.uid]);

  const { data: staffData, isLoading: isStaffLoading } = useDoc<Staff>(staffRef);

  // [SCR-822]: Live Operations Feed - Fixed permission leak for Master
  const recentProxiesQuery = useMemoFirebase(() => {
    // [SCR-822] CRITICAL: Master accounts trigger permission errors on collection list.
    // We suppress the real query if the user is MASTER to avoid the "trips list" crash.
    if (!firestore || !user?.uid || isMaster) return null; 
    
    return query(
      collection(firestore, 'trips'),
      where('agentId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );
  }, [firestore, user?.uid, isMaster]);

  const { data: realProxies, isLoading: isLoadingProxies } = useCollection<Trip>(recentProxiesQuery);

  // [SCR-822] DEVELOPER SANDBOX: Injected mock data for Master to visualize the feed
  const recentProxies = useMemo(() => {
    if (isMaster && (!realProxies || realProxies.length === 0)) {
      return [
        { id: 'mock-1', passengerName: 'أحمد علي', origin: 'amman', destination: 'riyadh', status: 'Planned', createdAt: new Date().toISOString() },
        { id: 'mock-2', passengerName: 'سارة محمد', origin: 'zarqa', destination: 'dubai', status: 'Awaiting-Offers', createdAt: new Date().toISOString() },
      ] as any[];
    }
    return realProxies || [];
  }, [realProxies, isMaster]);

  const metrics = useMemo(() => {
    if (isMaster && !staffData && !isStaffLoading) {
      return { target: 50, current: 35, progress: 70, bonus: 250, currency: 'JOD' };
    }
    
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
  }, [staffData, profile, isMaster, isStaffLoading]);

  const getStatusInfo = (status: string) => {
    switch(status) {
      case 'Planned': return { label: 'تم الحجز ✅', color: 'bg-emerald-500' };
      case 'Awaiting-Offers': return { label: 'الرابط نشط ⏳', color: 'bg-amber-500 animate-pulse' };
      case 'Pending-Carrier-Confirmation': return { label: 'بانتظار الكابتن 🚌', color: 'bg-blue-500' };
      case 'Cancelled': return { label: 'ملغاة ❌', color: 'bg-destructive' };
      default: return { label: status, color: 'bg-slate-400' };
    }
  };

  if (isLoading || isStaffLoading) {
     return (
        <div className="flex justify-center items-center h-screen"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
     );
  }

  if (profile?.role !== 'agent' && !isMaster && securityLevel !== 'ADMIN') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-8 text-center space-y-6">
        <div className="p-6 bg-destructive/10 rounded-full border border-destructive/20">
          <ShieldAlert className="h-20 w-20 text-destructive animate-pulse" />
        </div>
        <div className="max-w-md space-y-3">
          <h2 className="text-3xl font-black text-foreground">منطقة محظورة سيادياً</h2>
          <p className="text-muted-foreground font-bold">أنت تحاول الدخول إلى "سحاب الوكيل" بهوية غير مصرح لها.</p>
        </div>
        <Button variant="outline" className="gap-2 rounded-2xl" onClick={() => router.push('/')}>
          <ArrowRight className="h-4 w-4" /> العودة للساحة العامة
        </Button>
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
                <p className="text-[10px] font-mono text-primary/60 uppercase tracking-widest">Sovereign Agent Node v8.8</p>
              </div>
          </div>
          <div className="flex items-center gap-2">
            {isMaster && (
                <Badge variant="outline" className="bg-orange-500/10 text-orange-600 border-orange-500/20 font-black text-[8px] gap-1 px-2 uppercase shadow-sm rounded-full">
                    <Terminal className="h-2.5 w-2.5" /> Dev Mode
                </Badge>
            )}
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-black text-[9px] gap-1 px-3 py-1 shadow-sm rounded-full">
                <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                {isMaster ? 'وضع المعاينة السيادية' : 'نبض متصل'}
            </Badge>
          </div>
      </header>

      {/* Target Radar (Sovereign White & Gold) */}
      <Card className="border-primary/10 shadow-2xl overflow-hidden rounded-[2.5rem] bg-card/50 backdrop-blur-xl relative">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
        <CardHeader className="pb-2">
            <div className="flex justify-between items-start">
                <div className="space-y-1 text-right">
                    <CardTitle className="text-2xl font-black tracking-tight text-foreground">
                        {isMaster ? 'معاينة القائد الأعلى' : `مرحباً، ${profile?.firstName}`}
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
                <div className="relative pt-1">
                    <Progress value={metrics.progress} className="h-4 bg-muted rounded-full overflow-hidden border border-border/50 shadow-inner" />
                </div>
            </div>
        </CardContent>
      </Card>

      {/* [SCR-822] LIVE OPERATIONS RADAR - Fixed for Master View */}
      <div className="space-y-4">
        <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em] px-2 flex items-center justify-start gap-2">
            <Clock className="h-3 w-3 text-primary" />
            رادار الروابط النشطة
        </h3>
        <Card className="border-primary/10 bg-card/50 backdrop-blur-md rounded-3xl overflow-hidden shadow-sm">
            <CardContent className="p-0">
                {isLoadingProxies ? (
                    <div className="p-10 text-center"><Loader2 className="h-6 w-6 animate-spin text-primary/30 mx-auto" /></div>
                ) : (recentProxies.length === 0) ? (
                    <div className="p-10 text-center text-xs text-muted-foreground italic">لا توجد عمليات نشطة حالياً. ابدأ بالحجز الآن!</div>
                ) : (
                    <div className="divide-y border-border/50">
                        {recentProxies.map(proxy => {
                            const status = getStatusInfo(proxy.status);
                            return (
                                <div key={proxy.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors group">
                                    <div className="flex flex-col gap-1 text-right">
                                        <span className="text-sm font-black text-foreground">{proxy.passengerName || 'مسافر مجهول'}</span>
                                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-bold">
                                            <MapPin className="h-3 w-3 text-primary/60" />
                                            {proxy.origin} ◄ {proxy.destination}
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <div className="flex items-center gap-2">
                                            <div className={`h-1.5 w-1.5 rounded-full ${status.color}`} />
                                            <span className="text-[10px] font-black uppercase text-foreground">{status.label}</span>
                                        </div>
                                        <span className="text-[8px] font-mono opacity-50">
                                            {proxy.id.startsWith('mock') ? 'معاينة تطويرية' : formatDate(proxy.createdAt, 'HH:mm', locale)}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em] px-2 flex items-center justify-start gap-2">
            <Zap className="h-3 w-3 text-primary" />
            غرفة الحجز بالنيابة
        </h3>
        <ProxyBookingForm />
      </div>

      <Card className="bg-primary/5 border-dashed border-primary/20 rounded-3xl overflow-hidden shadow-inner">
          <CardContent className="p-6 flex items-start gap-4">
              <div className="bg-primary/10 p-3 rounded-2xl text-primary shrink-0">
                  <Coins className="h-6 w-6" />
              </div>
              <div className="space-y-1 text-right">
                  <h4 className="font-black text-xs text-primary uppercase tracking-widest">ميثاق العبور الميداني</h4>
                  <p className="text-[10px] text-muted-foreground leading-relaxed font-medium">
                      أيها الوكيل، الرابط السحري الذي تولده هو "ختم عبور" سيادي. تأكد من إبلاغ المسافر بضرورة تأكيد بياناته فور استلام الرابط لضمان احتساب الرحلة في رصيد أهدافك.
                  </p>
              </div>
          </CardContent>
      </Card>

    </div>
  );
}
