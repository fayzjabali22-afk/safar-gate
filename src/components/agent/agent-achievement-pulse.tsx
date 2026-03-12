
'use client';

import { useMemo, useCallback } from 'react';
import { TrendingUp, Terminal, Zap, Award, Wallet, ArrowUpRight } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { triggerHaptic } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

/**
 * @component AgentAchievementPulse
 * @description THE REINFORCED ACHIEVEMENT REACTOR (STERILIZED - V2.0 - SCR-852 FINANCIAL)
 * [V2.0]: Injected Current Balance and Lifetime Earnings tracking.
 * Protocol 16: Sterilized. Protocol 43: Independent UI Island.
 */

interface AchievementMetrics {
  target: number;
  current: number; // Count of trips
  bonus: number;
  currency: string;
  currentBalance?: number; // Real money available
  lifetimeEarnings?: number; // Total money ever made
}

interface AgentAchievementPulseProps {
  metrics: AchievementMetrics;
  isMaster: boolean;
  firstName?: string;
}

export function AgentAchievementPulse({ metrics, isMaster, firstName }: AgentAchievementPulseProps) {
  
  // [SCR-844] DIAMOND STERILIZATION: Pure SSOT calculation
  const progress = useMemo(() => {
    const { current, target } = metrics;
    if (!target || target <= 0) return 0;
    return Math.min((current / target) * 100, 100);
  }, [metrics]);

  const handleInteraction = useCallback(() => {
    triggerHaptic('light');
  }, []);

  return (
    <Card 
      className="border-primary/10 shadow-2xl overflow-hidden rounded-[2.5rem] bg-card relative cursor-pointer group active:scale-[0.98] transition-all"
      onClick={handleInteraction}
    >
      <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
      
      {/* Background Pulse Effect */}
      <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors duration-700" />

      <CardContent className="space-y-6 pt-6 text-right relative z-10">
          <div className="flex justify-between items-center">
              <div>
                  <h2 className="text-2xl font-black tracking-tight text-foreground">
                    {isMaster ? 'القائد فايز' : `كابتن ${firstName || ''}`}
                  </h2>
                  <div className="flex items-center gap-2 justify-end">
                    <Badge variant="outline" className="text-[8px] font-black bg-primary/5 text-primary border-primary/10 px-2 py-0">وكيل سيادي</Badge>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">محرّك الإنجازات</p>
                  </div>
              </div>
              <div className="p-3 bg-primary/10 rounded-2xl text-primary shadow-inner group-hover:rotate-12 transition-transform">
                  {isMaster ? <Terminal className="h-6 w-6" /> : <TrendingUp className="h-6 w-6" />}
              </div>
          </div>

          {/* Main Financial Grid */}
          <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-muted/30 rounded-3xl border border-dashed text-right shadow-inner hover:bg-muted/50 transition-colors relative overflow-hidden group/wallet">
                  <div className="absolute top-0 left-0 p-2 opacity-10 group-hover/wallet:scale-110 transition-transform">
                    <Wallet className="h-8 w-8" />
                  </div>
                  <span className="text-[9px] text-muted-foreground font-black uppercase flex items-center gap-1 justify-end">
                    الرصيد المتاح <ArrowUpRight className="h-2.5 w-2.5 text-emerald-500" />
                  </span>
                  <p className="text-2xl font-black text-emerald-500 font-mono">
                    {(metrics.currentBalance || 0).toFixed(2)} 
                    <span className="text-xs mr-1 opacity-70">{metrics.currency}</span>
                  </p>
              </div>
              
              <div className="p-4 bg-muted/30 rounded-3xl border border-dashed text-right shadow-inner hover:bg-muted/50 transition-colors">
                  <span className="text-[9px] text-muted-foreground font-black uppercase flex items-center gap-1 justify-end">
                    التقدم الميداني <Zap className="h-2.5 w-2.5 text-primary" />
                  </span>
                  <p className="text-2xl font-black text-foreground font-mono">
                    {metrics.current} 
                    <span className="text-xs text-muted-foreground font-bold mr-1">/ {metrics.target}</span>
                  </p>
              </div>
          </div>

          {/* Progress & Targets */}
          <div className="space-y-2">
              <div className="flex justify-between items-center text-[10px] font-black uppercase text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Award className="h-3 w-3 text-amber-500" />
                    <span>المكافأة المستهدفة: <span className="text-foreground font-mono">{metrics.bonus} {metrics.currency}</span></span>
                  </div>
                  <span className="text-primary font-mono">{progress.toFixed(0)}%</span>
              </div>
              <Progress value={progress} className="h-2 bg-muted rounded-full" />
          </div>

          <div className="pt-2 flex justify-between items-center border-t border-white/5">
            <span className="text-[9px] font-bold text-muted-foreground italic">إجمالي الأرباح التاريخية:</span>
            <span className="text-xs font-black text-primary font-mono">{(metrics.lifetimeEarnings || 0).toFixed(2)} {metrics.currency}</span>
          </div>
      </CardContent>
    </Card>
  );
}
