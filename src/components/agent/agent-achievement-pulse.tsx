'use client';

import { useMemo, useCallback, useState } from 'react';
import { TrendingUp, Terminal, Zap, Award, Wallet, ArrowUpRight, Coins } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { triggerHaptic } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { WithdrawalDialog } from './withdrawal-dialog';

/**
 * @component AgentAchievementPulse
 * @description THE REINFORCED ACHIEVEMENT REACTOR (STERILIZED - V3.0 - SC-853 FINANCIAL)
 * [V3.0]: Injected Withdrawal System Trigger. Enhanced financial visibility.
 * Protocol 16: Sterilized. Protocol 43: Independent UI Island.
 */

interface AchievementMetrics {
  target: number;
  current: number; 
  bonus: number;
  currency: string;
  currentBalance?: number; 
  lifetimeEarnings?: number; 
}

interface AgentAchievementPulseProps {
  metrics: AchievementMetrics;
  isMaster: boolean;
  firstName?: string;
}

export function AgentAchievementPulse({ metrics, isMaster, firstName }: AgentAchievementPulseProps) {
  const [isWithdrawalOpen, setIsWithdrawalOpen] = useState(false);
  
  const progress = useMemo(() => {
    const { current, target } = metrics;
    if (!target || target <= 0) return 0;
    return Math.min((current / target) * 100, 100);
  }, [metrics]);

  const handleWithdrawClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (isMaster) return;
    triggerHaptic('light');
    setIsWithdrawalOpen(true);
  }, [isMaster]);

  return (
    <>
      <Card 
        className="border-primary/10 shadow-2xl overflow-hidden rounded-[2.5rem] bg-card relative cursor-pointer group active:scale-[0.98] transition-all"
        onClick={() => triggerHaptic('light')}
      >
        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
        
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

            <div className="grid grid-cols-2 gap-4">
                <div 
                    className="p-4 bg-emerald-500/5 rounded-3xl border border-emerald-500/20 text-right shadow-inner hover:bg-emerald-500/10 transition-colors relative overflow-hidden group/wallet"
                    onClick={handleWithdrawClick}
                >
                    <div className="absolute top-0 left-0 p-2 opacity-10 group-hover/wallet:scale-110 transition-transform">
                      <Coins className="h-8 w-8 text-emerald-500" />
                    </div>
                    <span className="text-[9px] text-emerald-600/70 font-black uppercase flex items-center gap-1 justify-end">
                      الرصيد المتاح <ArrowUpRight className="h-2.5 w-2.5" />
                    </span>
                    <p className="text-2xl font-black text-emerald-500 font-mono">
                      {(metrics.currentBalance || 0).toFixed(2)} 
                      <span className="text-xs mr-1 opacity-70">{metrics.currency}</span>
                    </p>
                    {!isMaster && <span className="text-[7px] font-black text-emerald-600/50 block mt-1">اضغط للسحب ↗</span>}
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

      <WithdrawalDialog 
        isOpen={isWithdrawalOpen} 
        onOpenChange={setIsWithdrawalOpen} 
        availableBalance={metrics.currentBalance || 0} 
        currency={metrics.currency} 
      />
    </>
  );
}
