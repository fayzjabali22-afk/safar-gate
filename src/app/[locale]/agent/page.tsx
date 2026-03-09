
'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { ProxyBookingForm } from '@/components/agent/proxy-booking-form';
import { Target, Activity, ShieldCheck, Award, Coins, Cloud, Zap, ShieldAlert, ArrowRight } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

/**
 * @page AgentSovereignCloud
 * @description THE REINFORCED AGENT CLOUD (STERILIZED - V8.2 - DIAMOND SEAL)
 * [V8.2]: Eradicated legacy delegate guards. Enforced Staff Agent Identity.
 * Protocol 16: Structural Hygiene. Protocol 88: Zero-Waste Rendering.
 */
export default function AgentDashboard() {
  const { profile, isLoading, securityLevel } = useUserProfile();
  const router = useRouter();
  
  // [PROTOCOL 88]: Memoized Performance Metrics
  const metrics = useMemo(() => {
    if (!profile) return { target: 50, current: 0, progress: 0, bonus: 0 };
    const target = profile.agentTarget || 50;
    const current = profile.currentBalance || 0;
    return {
      target,
      current,
      progress: Math.min((current / target) * 100, 100),
      bonus: profile.agentBonus || 0,
      currency: profile.currency || 'JOD'
    };
  }, [profile]);

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-4 text-center">
            <Cloud className="h-12 w-12 text-primary animate-pulse" />
            <p className="text-primary font-mono text-[10px] uppercase tracking-[0.3em] animate-pulse">Authenticating Agent Node...</p>
        </div>
      </div>
    );
  }

  // [V8.2] REINFORCED GUARD: Strictly for Registered Staff Agents
  const isAgent = profile?.role === 'agent';
  const isAdmin = securityLevel === 'MASTER' || securityLevel === 'ADMIN';

  if (!isAgent && !isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 p-8 text-center space-y-6">
        <div className="p-6 bg-destructive/10 rounded-full border border-destructive/20">
          <ShieldAlert className="h-20 w-20 text-destructive animate-pulse" />
        </div>
        <div className="max-w-md space-y-3">
          <h2 className="text-3xl font-black text-white">منطقة محظورة سيادياً</h2>
          <p className="text-slate-400 font-bold">
            أنت تحاول الدخول إلى "سحاب الوكيل" بهوية غير مصرح لها. هذا المسار مخصص حصراً للوكلاء المعتمدين لدى القلعة.
          </p>
        </div>
        <Button variant="outline" className="gap-2 border-white/10 text-white hover:bg-white/5" onClick={() => router.push('/')}>
          <ArrowRight className="h-4 w-4" /> العودة للساحة العامة
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-950 p-4 pb-24 space-y-6 text-slate-200 animate-in fade-in duration-700" dir="rtl">
      
      <header className="flex justify-between items-center px-2 py-4">
          <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-xl border border-primary/20">
                <Cloud className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="font-black text-xl tracking-tighter text-white">سحاب الوكيل</h1>
                <p className="text-[8px] font-mono text-primary/60 uppercase tracking-widest">Sovereign Agent Node v8.2</p>
              </div>
          </div>
          <div className="flex flex-col items-end">
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-black text-[9px] gap-1 px-2">
                <div className="h-1 w-1 rounded-full bg-emerald-400 animate-ping" />
                متصل بالنواة
            </Badge>
          </div>
      </header>

      {/* Target Radar - The Heart of the Cloud */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden ring-1 ring-white/10 border border-slate-700/50">
        <div className="absolute top-0 right-0 p-4 opacity-5 rotate-12"><Zap className="h-40 w-40" /></div>
        <div className="relative z-10 space-y-6">
            <div className="space-y-1">
                <h2 className="text-2xl font-black tracking-tight">مرحباً كابتن، {profile?.firstName}</h2>
                <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                    <ShieldCheck className="h-3 w-3 text-primary" />
                    Sovereign Agent Genome Verified
                </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <div className="flex flex-col">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">التقدم الميداني</span>
                    <span className="text-3xl font-black font-mono">{metrics.current} <span className="text-xs text-primary">/ {metrics.target}</span></span>
                </div>
                <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">المكافأة الموعودة</span>
                    <p className="text-xl font-black text-emerald-400 font-mono">
                        {metrics.bonus} <span className="text-xs">{metrics.currency}</span>
                    </p>
                </div>
              </div>
              
              <div className="relative pt-2">
                <Progress value={metrics.progress} className="h-3 bg-slate-950 rounded-full overflow-hidden border border-white/5 shadow-inner" />
                <div className="absolute inset-0 bg-primary/20 blur-xl -z-10 opacity-30" />
              </div>
              
              <p className="text-[9px] text-slate-500 font-bold text-center italic">
                * عند الوصول إلى الهدف، سيتم صرف المكافأة آلياً لدفترك المالي.
              </p>
            </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] px-2 flex items-center gap-2">
            <Activity className="h-3 w-3" /> غرفة الحجز بالنيابة
        </h3>
        <ProxyBookingForm />
      </div>

      <div className="p-6 bg-primary/5 rounded-3xl border border-dashed border-primary/20 space-y-3">
          <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-primary" />
              <h4 className="font-black text-xs text-primary uppercase">ميثاق العبور</h4>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed font-medium">
              أيها الوكيل، الرابط السحري الذي تولده هو <strong>"ختم عبور"</strong> سيادي. تأكد من إبلاغ المسافر بضرورة تأكيد بياناته فور استلام الرابط لضمان حجز المقاعد.
          </p>
      </div>

    </div>
  );
}
