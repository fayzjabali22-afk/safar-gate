'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { ProxyBookingForm } from '@/components/agent/proxy-booking-form';
import { Target, Coins, Activity, ShieldCheck, Award } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';

/**
 * @page AgentDashboard
 * @description THE REINFORCED AGENT NODE (STERILIZED - SCR-702 V1.0)
 * [SCR-702]: Dedicated gateway for Agents to manage targets and proxy bookings.
 * Protocol 16: Structural Hygiene. Protocol 88: Resource Protection.
 */
export default function AgentDashboard() {
  const { profile, isLoading } = useUserProfile();
  
  if (isLoading) {
      return (
          <div className="flex h-screen w-full items-center justify-center bg-slate-50">
              <Activity className="h-12 w-12 animate-spin text-primary opacity-20" />
          </div>
      );
  }

  // Protocol 88: Null-Safe fallback for Agent Genome
  const target = profile?.agentTarget || 50;
  const current = profile?.currentBalance || 0; 
  const progress = Math.min((current / target) * 100, 100);

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 p-4 pb-24 space-y-6" dir="rtl">
      
      <header className="flex justify-between items-center px-2">
          <div className="flex items-center gap-2">
              <Award className="h-6 w-6 text-primary" />
              <h1 className="font-black text-xl tracking-tighter text-slate-900">بوابة الوكيل</h1>
          </div>
          <Badge variant="outline" className="bg-white border-primary/20 text-primary font-black uppercase tracking-widest text-[10px] h-6">
              Verified Agent
          </Badge>
      </header>

      {/* Target Radar (Sovereign Visualization) */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden ring-4 ring-white border border-slate-700">
        <div className="absolute top-0 right-0 p-4 opacity-10 rotate-12"><Target className="h-32 w-32" /></div>
        <div className="relative z-10 space-y-6">
            <div className="space-y-1">
                <h2 className="text-2xl font-black tracking-tight">مرحباً، {profile?.firstName}</h2>
                <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                    <ShieldCheck className="h-3 w-3 text-emerald-400" />
                    Sovereign Logistics Node Active
                </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between text-sm font-black">
                <span className="flex items-center gap-2">الرحلات: <span className="text-emerald-400 text-lg">{current}</span></span>
                <span>الهدف: {target}</span>
              </div>
              <Progress value={progress} className="h-4 bg-slate-700 rounded-full overflow-hidden border border-slate-600 shadow-inner" />
              <div className="flex justify-between items-center pt-1">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">مكافأة الهدف التقديرية</p>
                  <p className="text-sm font-black text-emerald-400">
                    {profile?.agentBonus || 0} {profile?.currency || 'JOD'}
                  </p>
              </div>
            </div>
        </div>
      </div>

      {/* Proxy Injection Area */}
      <ProxyBookingForm />

      <div className="p-6 bg-primary/5 rounded-3xl border border-dashed border-primary/20 space-y-2">
          <h4 className="font-black text-xs text-primary flex items-center gap-2">
              <Coins className="h-4 w-4" /> ميثاق الوكالة الرقمية
          </h4>
          <p className="text-[10px] text-muted-foreground leading-relaxed font-bold">
              أيها الوكيل، كل حجز تقوم به يتم تتبعه جنائياً برقم هويتك. توليد الرابط السحري هو "توقيع سيادي" منك بمسؤوليتك عن دقة بيانات الراكب.
          </p>
      </div>

    </div>
  );
}
