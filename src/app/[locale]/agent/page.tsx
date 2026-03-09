'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { ProxyBookingForm } from '@/components/agent/proxy-booking-form';
import { Activity, ShieldCheck, ShieldAlert, ArrowRight, Cloud, Coins, Loader2, Zap } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { Staff } from '@/types/staff';

/**
 * @page AgentDashboard
 * @description THE REINFORCED SOVEREIGN CLOUD (STERILIZED - SCR-816 V1.0)
 * [SCR-816]: Visual Alignment - Purged Sci-Fi Dark Mode for clean Sovereign identity.
 * Injected Safar-Gate official CSS tokens (bg-card, text-foreground, primary).
 * Protocols: 16 (Hygiene), 88 (Zero Waste), 13 (Visual PWA Perfection).
 */
export default function AgentDashboard() {
  const { profile, isLoading, securityLevel, user } = useUserProfile();
  const firestore = useFirestore();
  const router = useRouter();
  
  // [PROTOCOL 88]: Sovereign Artery - Fetching deep financial metrics from Staff Registry (Correct SSOT)
  const staffRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'staff_registry', user.uid);
  }, [firestore, user?.uid]);

  const { data: staffData, isLoading: isStaffLoading } = useDoc<Staff>(staffRef);

  // [PROTOCOL 88]: Memoized Performance Metrics from the true Source of Truth
  const metrics = useMemo(() => {
    // [SCR-814] DEV OVERRIDE: If Master is viewing and no staff record exists, show Ghost Data for testing
    if (securityLevel === 'MASTER' && !staffData && !isStaffLoading) {
      return {
        target: 100,
        current: 85,
        progress: 85,
        bonus: 500,
        currency: 'USD'
      };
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
      currency: profile?.currency || 'JOD'
    };
  }, [staffData, profile, securityLevel, isStaffLoading]);

  if (isLoading || isStaffLoading) {
     return (
        <div className="flex justify-center items-center h-screen"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
     );
  }

  // [PROTOCOL 30]: Zero-Trust UI. Double checking role at the component level to prevent overlap.
  if (profile?.role !== 'agent' && securityLevel !== 'MASTER' && securityLevel !== 'ADMIN') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-8 text-center space-y-6">
        <div className="p-6 bg-destructive/10 rounded-full border border-destructive/20">
          <ShieldAlert className="h-20 w-20 text-destructive animate-pulse" />
        </div>
        <div className="max-w-md space-y-3">
          <h2 className="text-3xl font-black text-foreground">منطقة محظورة سيادياً</h2>
          <p className="text-muted-foreground font-bold">
            أنت تحاول الدخول إلى "سحاب الوكيل" بهوية غير مصرح لها.
          </p>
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
                <p className="text-[10px] font-mono text-primary/60 uppercase tracking-widest">Sovereign Agent Node v8.6</p>
              </div>
          </div>
          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-black text-[9px] gap-1 px-3 py-1 shadow-sm rounded-full">
              <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              {securityLevel === 'MASTER' ? 'وضع المعاينة السيادية' : 'نبض متصل'}
          </Badge>
      </header>

      {/* [SCR-816] Target Radar: Visual Sovereignty Restored (Safar-Gate Light Theme) */}
      <Card className="border-primary/10 shadow-2xl overflow-hidden rounded-[2.5rem] bg-card/50 backdrop-blur-xl relative">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
        <div className="absolute top-0 right-0 p-4 opacity-5 rotate-12 -z-10"><Zap className="h-40 w-40 text-primary" /></div>
        
        <CardHeader className="pb-2">
            <div className="flex justify-between items-start">
                <div className="space-y-1">
                    <CardTitle className="text-2xl font-black tracking-tight text-foreground">مرحباً، {profile?.firstName}</CardTitle>
                    <div className="flex items-center gap-2 text-muted-foreground text-[10px] font-bold uppercase tracking-widest">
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
                <div className="p-4 bg-muted/30 rounded-3xl border border-dashed space-y-1">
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
            
            <div className="space-y-3">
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

      <div className="space-y-4">
        <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em] px-2 flex items-center justify-start gap-2">
            <Zap className="h-3 w-3 text-primary" />
            غرفة الحجز بالنيابة
        </h3>
        <ProxyBookingForm />
      </div>

      <Card className="bg-primary/5 border-dashed border-primary/20 rounded-3xl overflow-hidden">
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
