'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { ProxyBookingForm } from '@/components/agent/proxy-booking-form';
import { Activity, ShieldCheck, ShieldAlert, ArrowRight, Cloud, Coins, Loader2, Zap } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { Staff } from '@/types/staff';

/**
 * @page AgentDashboard
 * @description THE REINFORCED AGENT CLOUD (STERILIZED - SC-812 V1.2)
 * [SC-812 V1.2]: FIXED SSOT. Reading true financial genome from staff_registry.
 * [SCR-814]: Injected Dev Override for MASTER role to show mock data if record is missing.
 * Protocol 16 & 88 applied strictly.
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
        <div className="flex justify-center items-center h-40"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
     );
  }

  // [SC-812] REINFORCED GUARD: Strictly verify Agent role to prevent Traveler overlap
  if (profile?.role !== 'agent' && securityLevel !== 'MASTER' && securityLevel !== 'ADMIN') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] bg-background p-8 text-center space-y-6">
        <div className="p-6 bg-destructive/10 rounded-full border border-destructive/20">
          <ShieldAlert className="h-20 w-20 text-destructive animate-pulse" />
        </div>
        <div className="max-w-md space-y-3">
          <h2 className="text-3xl font-black">منطقة محظورة سيادياً</h2>
          <p className="text-slate-400 font-bold">
            أنت تحاول الدخول إلى "سحاب الوكيل" بهوية غير مصرح لها.
          </p>
        </div>
        <Button variant="outline" className="gap-2" onClick={() => router.push('/')}>
          <ArrowRight className="h-4 w-4" /> العودة للساحة العامة
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-700 pb-24" dir="rtl">
      
      <header className="flex justify-between items-center px-2">
          <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-xl border border-primary/20">
                <Cloud className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="font-black text-xl tracking-tighter">سحاب الوكيل</h1>
                <p className="text-[8px] font-mono text-primary/60 uppercase tracking-widest">Sovereign Agent Node v8.2</p>
              </div>
          </div>
          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-black text-[9px] gap-1 px-3 py-1 shadow-sm">
              <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
              {securityLevel === 'MASTER' ? 'وضع المعاينة السيادية' : 'نبض متصل'}
          </Badge>
      </header>

      {/* Target Radar (Visualized Financial Genome) */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden ring-1 ring-white/10 border border-slate-700/50">
        <div className="absolute top-0 right-0 p-4 opacity-5 rotate-12"><Zap className="h-40 w-40" /></div>
        <div className="relative z-10 space-y-6 text-right">
            <div className="space-y-1">
                <h2 className="text-2xl font-black tracking-tight">مرحباً، {profile?.firstName}</h2>
                <div className="flex items-center justify-end gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                    Sovereign Identity Verified
                    <ShieldCheck className="h-3 w-3 text-primary" />
                </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">المكافأة الموعودة</span>
                    <p className="text-xl font-black text-emerald-400 font-mono">
                        {metrics.bonus} <span className="text-xs">{metrics.currency}</span>
                    </p>
                </div>
                <div className="flex flex-col items-end">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">التقدم الميداني</span>
                    <span className="text-3xl font-black font-mono">{metrics.current} <span className="text-xs text-primary">/ {metrics.target}</span></span>
                </div>
              </div>
              
              <div className="relative pt-2">
                <Progress value={metrics.progress} className="h-3 bg-slate-950 rounded-full overflow-hidden border border-white/5 shadow-inner" />
                <div className="absolute inset-0 bg-primary/20 blur-xl -z-10 opacity-30" />
              </div>
            </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] px-2 flex items-center justify-end gap-2">
            غرفة الحجز بالنيابة
            <Activity className="h-3 w-3 text-primary" />
        </h3>
        <ProxyBookingForm />
      </div>

      <div className="p-6 bg-primary/5 rounded-3xl border border-dashed border-primary/20 space-y-3">
          <div className="flex items-center justify-end gap-2">
              <h4 className="font-black text-xs text-primary uppercase">ميثاق العبور</h4>
              <Coins className="h-4 w-4 text-primary" />
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed font-medium text-right">
              أيها الوكيل، الرابط السحري الذي تولده هو "ختم عبور" سيادي. تأكد من إبلاغ المسافر بضرورة تأكيد بياناته فور استلام الرابط لضمان حجز المقاعد.
          </p>
      </div>

    </div>
  );
}
