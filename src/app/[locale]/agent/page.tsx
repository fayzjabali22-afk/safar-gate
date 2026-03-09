'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { ProxyBookingForm } from '@/components/agent/proxy-booking-form';
import { Target, Activity, ShieldCheck, Award, Coins } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useMemo } from 'react';

/**
 * @page AgentDashboard
 * @description THE REINFORCED AGENT NODE (STERILIZED - V7.1)
 * [V7.1]: Sterilized metrics calculation. Protocol 88: Zero-Waste Rendering.
 */
export default function AgentDashboard() {
  const { profile, isLoading } = useUserProfile();
  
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
      <div className="flex h-screen w-full items-center justify-center bg-slate-50">
        <Activity className="h-12 w-12 animate-spin text-primary opacity-20" />
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 p-4 pb-24 space-y-6" dir="rtl">
      
      <header className="flex justify-between items-center px-2">
          <div className="flex items-center gap-2">
              <Award className="h-6 w-6 text-primary" />
              <h1 className="font-black text-xl tracking-tighter text-slate-900">بوابة الوكيل</h1>
          </div>
          <Badge variant="outline" className="bg-white border-primary/20 text-primary font-black uppercase tracking-widest text-[10px] h-6">
              Sovereign Node
          </Badge>
      </header>

      {/* Target Radar (Visual Sovereignity) */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden ring-4 ring-white border border-slate-700">
        <div className="absolute top-0 right-0 p-4 opacity-10 rotate-12"><Target className="h-32 w-32" /></div>
        <div className="relative z-10 space-y-6">
            <div className="space-y-1">
                <h2 className="text-2xl font-black tracking-tight">مرحباً، {profile?.firstName}</h2>
                <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                    <ShieldCheck className="h-3 w-3 text-emerald-400" />
                    Agent Genome Active
                </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between text-sm font-black">
                <span className="flex items-center gap-2">الرحلات: <span className="text-emerald-400 text-lg">{metrics.current}</span></span>
                <span>الهدف: {metrics.target}</span>
              </div>
              <Progress value={metrics.progress} className="h-4 bg-slate-700 rounded-full overflow-hidden border border-slate-600 shadow-inner" />
              <div className="flex justify-between items-center pt-1">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">المكافأة التقديرية</p>
                  <p className="text-sm font-black text-emerald-400">
                    {metrics.bonus} {metrics.currency}
                  </p>
              </div>
            </div>
        </div>
      </div>

      <ProxyBookingForm />

      <div className="p-6 bg-primary/5 rounded-3xl border border-dashed border-primary/20 space-y-2">
          <h4 className="font-black text-xs text-primary flex items-center gap-2">
              <Coins className="h-4 w-4" /> ميثاق الوكالة
          </h4>
          <p className="text-[10px] text-muted-foreground leading-relaxed font-bold">
              أيها الوكيل، كل حجز بالنيابة يوثق هويتك الرقمية في السجل الجنائي للقلعة. دقة بيانات الراكب هي مسؤوليتك المهنية الأولى.
          </p>
      </div>

    </div>
  );
}
